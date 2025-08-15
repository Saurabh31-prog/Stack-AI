// import React from "react";
// import { assets } from "../assets/assets";
// import { useNavigate } from "react-router-dom";
// import { ArrowRight } from "lucide-react";
// import { useClerk, UserButton, useUser } from "@clerk/clerk-react";

// const Navbar = () => {
//   const navigate = useNavigate();

//   const { user } = useUser();
//   const { openSignIn } = useClerk();

//   return (
//     <div className="fixed z-5 w-full flex justify-between items-center py-3 px-4 sm:px-20 xl:px-32 cursor-pointer select-none">
//       {/* Logo group */}
//       <div className="flex items-center gap-2">
//         <img
//           src={assets.logo1}
//           alt="logo"
//           className="w-5 sm:w-9 cursor-pointer"
//           onClick={() => navigate("/")}
//         />
//         <img
//           src={assets.stackai}
//           alt="logo"
//           className="w-14 sm:w-34 cursor-pointer"
//           onClick={() => navigate("/")}
//         />
//       </div>

//       {user ? (
//         <UserButton />
//       ) : (
//         <button
//           onClick={openSignIn}
//           className="flex items-center gap-2 rounded-full text-sm cursor-pointer bg-primary text-white px-10 py-2.5"
//         >
//           Get Started <ArrowRight className="w-4 h-4" />
//         </button>
//       )}
//     </div>
//   );
// };

// export default Navbar;


import React, { useState, useEffect } from "react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useClerk, UserButton, useUser } from "@clerk/clerk-react";

const Navbar = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { openSignIn } = useClerk();

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10); // Trigger blur after 10px scroll
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={`fixed top-0 left-0 w-full z-50 flex justify-between items-center py-3 px-4 sm:px-20 xl:px-32 cursor-pointer select-none transition-all duration-300 ${
        scrolled
          ? "backdrop-blur-md bg-white/40 shadow-sm"
          : "bg-transparent"
      }`}
    >
      {/* Logo group */}
      <div className="flex items-center gap-2">
        <img
          src={assets.logo1}
          alt="logo"
          className="w-5 sm:w-9 cursor-pointer"
          onClick={() => navigate("/")}
        />
        <img
          src={assets.stackai}
          alt="Stack AI"
          className="w-14 sm:w-34 cursor-pointer"
          onClick={() => navigate("/")}
        />
      </div>

      {user ? (
        <UserButton />
      ) : (
        <button
          onClick={openSignIn}
          className="flex items-center gap-2 rounded-full text-sm cursor-pointer bg-primary text-white px-10 py-2.5 transition-colors hover:bg-primary/90"
        >
          Get Started <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default Navbar;
