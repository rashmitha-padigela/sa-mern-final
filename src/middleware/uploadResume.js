import crypto from "crypto";
import fs from "fs";
import multer from "multer";
import path from "path";

const uploadDirectory = path.resolve("uploads");

// Create uploads folder if it doesn't exist
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueName = `${crypto.randomUUID()}.pdf`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const isPdf =
    path.extname(file.originalname).toLowerCase() === ".pdf" && file.mimetype === "application/pdf";

  if (!isPdf) {
    return cb(new Error("Only PDF resumes are accepted."));
  }

  cb(null, true);
};

const uploadResume = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

export default uploadResume;
