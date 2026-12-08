
import fs from "fs";
import path from "path";

import Career from "../models/Career.js";

const uploadDirectory = path.resolve("uploads");

export async function downloadResume(req, res, next) {
  try {
    const application = await Career.findById(req.params.id)
      .select("resume");

    if (!application || !application.resume?.storageKey) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    const storageKey = application.resume.storageKey;

    // Only accept server-generated UUID PDF filenames.
    if (!/^[0-9a-f-]{36}\.pdf$/i.test(storageKey)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume reference.",
      });
    }

    const filePath = path.resolve(uploadDirectory, storageKey);

    if (path.dirname(filePath) !== uploadDirectory) {
      return res.status(400).json({
        success: false,
        message: "Invalid file path.",
      });
    }

    await fs.promises.access(filePath, fs.constants.R_OK);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="resume-${application._id}.pdf"`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.sendFile(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "Resume file is unavailable.",
      });
    }

    next(error);
  }
}
