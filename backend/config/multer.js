import multer from "multer";

// Store uploaded files on disk (default temp folder & filenames)
const storage = multer.diskStorage({});

// Multer middleware for handling file uploads
export const upload = multer({ storage });

/*
#multer.js file is essentially middleware configuration for file uploads in Express. */