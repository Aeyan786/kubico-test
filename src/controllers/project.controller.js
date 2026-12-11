import * as clientModel from '../models/client.model.js';
import * as projectModel from '../models/project.model.js';
import { AppError, sendSuccess } from '../utils/http.js';

const findProjectOr404 = async (id) => {
  const project = await projectModel.findById(id);
  if (!project) throw new AppError(404, 'Project not found');
  return project;
};

// Links the project to the client with this email, or creates that client
// (with a My Kubico invite) if there is none. An existing client's name and
// phone are not overwritten; edit those through the clients endpoints.
export const create = async (req, res) => {
  const { client_name, client_email, client_phone, ...projectFields } = req.body;

  let client = await clientModel.findByEmail(client_email);
  const clientCreated = !client;
  if (clientCreated) {
    client = await clientModel.createWithAccount(
      { full_name: client_name, email: client_email, phone: client_phone },
      req.profile.id,
    );
  }

  let project;
  try {
    project = await projectModel.create({
      ...projectFields,
      client_id: client.id,
      created_by: req.profile.id,
    });
  } catch (err) {
    if (clientCreated) {
      await clientModel.removeWithAccount(client).catch((cleanupErr) =>
        console.error(`Failed to remove client ${client.id} after project creation failed:`, cleanupErr),
      );
    }
    throw err;
  }

  sendSuccess(res, { ...project, client_created: clientCreated }, 201);
};

export const list = async (req, res) => {
  sendSuccess(res, await projectModel.findAll());
};

export const getById = async (req, res) => {
  sendSuccess(res, await findProjectOr404(req.params.id));
};

export const update = async (req, res) => {
  const project = await findProjectOr404(req.params.id);

  // When only one date changes, check it against the stored other date.
  const startDate = req.body.start_date ?? project.start_date;
  const endDate = req.body.end_date ?? project.end_date;
  if (endDate < startDate) {
    throw new AppError(400, 'Validation failed', [
      { field: 'end_date', message: 'end_date must be on or after start_date' },
    ]);
  }

  sendSuccess(res, await projectModel.update(project.id, req.body));
};

// Deletes the project only; the client and their login are kept.
export const remove = async (req, res) => {
  const project = await findProjectOr404(req.params.id);
  await projectModel.remove(project.id);
  sendSuccess(res, { id: project.id });
};
