import fs from "fs/promises";
import path from "path";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function validateResume(req, res, next) {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your resume.",
      });
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      await fs.unlink(file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Resume must not exceed 5 MB.",
      });
    }

    // Check extension
    if (path.extname(file.originalname).toLowerCase() !== ".pdf") {
      await fs.unlink(file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Only PDF resumes are accepted.",
      });
    }

    // Check MIME type
    if (file.mimetype !== "application/pdf") {
      await fs.unlink(file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "Invalid file type. Please upload a PDF.",
      });
    }

    // Check actual file signature
    const handle = await fs.open(file.path, "r");
    const buffer = Buffer.alloc(5);

    try {
      const { bytesRead } = await handle.read(buffer, 0, 5, 0);

      if (bytesRead !== 5 || buffer.toString("ascii") !== "%PDF-") {
        await fs.unlink(file.path).catch(() => {});

        return res.status(400).json({
          success: false,
          message: "The uploaded file is not a valid PDF.",
        });
      }
    } finally {
      await handle.close();
    }

    next();
  } catch (error) {
    next(error);
  }
}
