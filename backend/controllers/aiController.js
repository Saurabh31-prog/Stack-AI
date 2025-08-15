import OpenAI from "openai";
import "dotenv/config";
import sql from "../config/db.js";
import { clerkClient } from "@clerk/express";
import { response } from "express";
import { v2 as cloudinary } from "cloudinary";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import pdf from "pdf-parse/lib/pdf-parse.js";

// Create an OpenAI client configured to use Google's Gemini API
const AI = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

//generate article
export const generateArticle = async (req, res) => {
  try {
    // Extracts authenticated user's ID
    const { userId } = req.auth();
    const { prompt, length } = req.body;
    const plan = req.plan;
    const free_usage = req.free_usage;

    // Limit check: free users can only generate up to 10 articles
    if (plan !== "premium" && free_usage >= 10) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue with this feature",
      });
    }

    // Calls Gemini API through OpenAI's client to generate text
    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [
        {
          role: "user", // Gemini sees this as the user's input
          content: prompt,
        },
      ],

      temperature: 0.7, // Controls creativity/randomness
      max_tokens: length, // Max output tokens
    });

    // Extracts the generated text from the API response
    const content = response.choices[0].message.content;

    // Inserts the generated article into the 'creations' table in Postgres
    // 'publish' is set to false by default (not publicly visible yet)
    await sql`
  INSERT INTO creations (user_id, prompt, content, type, publish)
  VALUES (${userId}, ${prompt}, ${content}, 'article', false)
`;

    // If user is not premium, increment their usage counter in Clerk's private metadata
    if (plan !== "premium") {
      await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata: {
          free_usage: free_usage + 1,
        },
      });
    }

    // Send generated content back to the client
    res.json({ success: true, content });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

//generate blog title
export const generateBlogTitle = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { prompt } = req.body;
    const plan = req.plan;
    const free_usage = req.free_usage;

    if (plan !== "premium" && free_usage >= 10) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue with this feature",
      });
    }

    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],

      temperature: 0.7,
      max_tokens: 100,
    });

    const content = response.choices[0].message.content;

    await sql`
  INSERT INTO creations (user_id, prompt, content, type, publish)
  VALUES (${userId}, ${prompt}, ${content}, 'blog-title', false)
`;

    if (plan !== "premium") {
      await clerkClient.users.updateUserMetadata(userId, {
        privateMetadata: {
          free_usage: free_usage + 1,
        },
      });
    }

    res.json({ success: true, content });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

//generate image
export const generateImage = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { prompt, publish } = req.body;
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium users",
      });
    }

    // ClipDrop API form data
    const formData = new FormData();
    formData.append("prompt", prompt);

    // Call ClipDrop API
    const { data } = await axios.post(
      "https://clipdrop-api.co/text-to-image/v1",
      formData,
      {
        headers: {
          "x-api-key": process.env.CLIPDROP_API_KEY,
          ...formData.getHeaders(), // ✅ multipart boundary
        },
        responseType: "arraybuffer",
      }
    );

    // Convert to base64 for Cloudinary
    const base64Image = `data:image/png;base64,${Buffer.from(
      data,
      "binary"
    ).toString("base64")}`;

    // Upload to Cloudinary
    const { secure_url } = await cloudinary.uploader.upload(base64Image);

    // Store in DB
    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, ${prompt}, ${secure_url}, 'image', ${!!publish})
    `;

    res.json({ success: true, secure_url });
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};

//remove image background
export const removeImageBackground = async (req, res) => {
  try {
    const { userId } = req.auth();
    //image will added in the req.file using multer middleware
    const image = req.file;
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium users",
      });
    }

    //remove background from cloudinary

    // Upload to Cloudinary
    const { secure_url } = await cloudinary.uploader.upload(image.path, {
      transformation: [
        {
          effect: "background_removal",
          background_removal: "remove_the_background",
        },
      ],
    });

    // Store in DB
    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, 'Remove Background from Image' , ${secure_url}, 'image', false)
    `;

    res.json({ success: true, content: secure_url });
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};

//remove image object
export const removeImageObject = async (req, res) => {
  try {
    const { userId } = req.auth(); // Get user ID from auth middleware
    const image = req.file; // Uploaded image from multer middleware
    const plan = req.plan; // Plan info set by previous middleware
    const { object } = req.body; // Object name to remove, from request body

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium users",
      });
    }

    //remove object code---

    // Step 1: Upload original image to Cloudinary
    const { public_id } = await cloudinary.uploader.upload(image.path);

    // Step 2: Apply object removal transformation
    // 'gen_remove' effect removes the specified object from the image
    // Step 2: Apply object removal transformation
    const imageUrl = cloudinary.url(public_id, {
      transformation: [
        {
          effect: `gen_remove:${encodeURIComponent(object.trim())}`,
        },
      ],
      resource_type: "image",
    });

    // save in DB
    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, ${`Remove ${object} from Image`} , ${imageUrl}, 'image', false)
    `;

    res.json({ success: true, content: imageUrl });
  } catch (error) {
    // Log Cloudinary error response if available
    console.error(error.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};

//review resume
export const resumeReview = async (req, res) => {
  try {
    const { userId } = req.auth(); // Get user ID from auth middleware
    const resume = req.file; // Uploaded file from multer middleware
    const plan = req.plan; // Plan info set by previous middleware

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium users",
      });
    }

    //review resume--
    //check file size
    if (resume.size > 5 > 1024 * 1024) {
      return res.json({
        success: false,
        message: "File size is too large.Upload file smaller than 5 MB",
      });
    }

    //It reads the uploaded file from disk and stores its binary contents in memory as dataBuffer.
    const dataBuffer = fs.readFileSync(resume.path);
    const pdfData = await pdf(dataBuffer);

    const prompt = `Review the resume and provide feedback on its strengths, weakness, and area of improvement. Resume Content:\n\n${pdfData.text}`;

    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [
        {
          role: "user", // Gemini sees this as the user's input
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });
    const content = response.choices[0].message.content;

    // save in DB
    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, 'Review the uploaded resume' , ${content}, 'resume-review', false)
    `;

    res.json({ success: true, content: content });
  } catch (error) {
    // Log Cloudinary error response if available
    console.error(error.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};
