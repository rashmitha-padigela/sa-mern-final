
import Client from "../models/Client.js";
import Contact from "../models/Contact.js";

export async function getEnquiries(req, res, next) {
  try {
    const {
      source = "all",
      status,
      service,
      search,
      page = "1",
      limit = "20",
    } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    if (!["all", "client", "contact"].includes(source)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enquiry source.",
      });
    }

    const clientFilter = {};
    const contactFilter = {};

    if (status) {
      clientFilter.status = status;
      contactFilter.status = status;
    }

    if (service) {
      clientFilter.serviceInterestedIn = service;
    }

    if (search) {
      const escaped = String(search)
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      clientFilter.$or = [
        { fullName: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { companyName: { $regex: escaped, $options: "i" } },
      ];

      contactFilter.$or = [
        { firstName: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { message: { $regex: escaped, $options: "i" } },
      ];
    }

    const fetchClients = source !== "contact";
    const fetchContacts = source !== "client";

    const [clients, contacts, clientCount, contactCount] =
      await Promise.all([
        fetchClients
          ? Client.find(clientFilter).sort({ createdAt: -1 }).lean()
          : [],

        fetchContacts
          ? Contact.find(contactFilter).sort({ createdAt: -1 }).lean()
          : [],

        fetchClients ? Client.countDocuments(clientFilter) : 0,

        fetchContacts ? Contact.countDocuments(contactFilter) : 0,
      ]);

    const combined = [
      ...clients.map((item) => ({
        ...item,
        source: "client",
        displayName: item.fullName,
      })),

      ...contacts.map((item) => ({
        ...item,
        source: "contact",
        displayName: item.firstName,
      })),
    ].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    const total = clientCount + contactCount;

    const data = combined.slice(
      (pageNumber - 1) * pageSize,
      pageNumber * pageSize
    );

    return res.json({
      success: true,
      data,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
}
