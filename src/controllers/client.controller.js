import * as accountModel from '../models/account.model.js';
import * as clientModel from '../models/client.model.js';
import { AppError, sendSuccess } from '../utils/http.js';

const findClientOr404 = async (id) => {
  const client = await clientModel.findById(id);
  if (!client) throw new AppError(404, 'Client not found');
  return client;
};

// Creates the client record and their My Kubico login (invite email).
export const create = async (req, res) => {
  if (await clientModel.findByEmail(req.body.email)) {
    throw new AppError(409, 'A client with this email already exists');
  }
  sendSuccess(res, await clientModel.createWithAccount(req.body, req.profile.id), 201);
};

export const list = async (req, res) => {
  sendSuccess(res, await clientModel.findAll());
};

export const getById = async (req, res) => {
  const client = await clientModel.findByIdWithProjects(req.params.id);
  if (!client) throw new AppError(404, 'Client not found');
  sendSuccess(res, client);
};

export const update = async (req, res) => {
  const client = await findClientOr404(req.params.id);
  const { email } = req.body;

  if (email && email !== client.email) {
    const other = await clientModel.findByEmail(email);
    if (other) throw new AppError(409, 'A client with this email already exists');
    // Keep the My Kubico login email in step with the client record.
    if (client.user_id) await accountModel.updateEmail(client.user_id, email);
  }

  sendSuccess(res, await clientModel.update(client.id, req.body));
};

// Removes the client and their login. Refused while they still have projects.
export const remove = async (req, res) => {
  const client = await findClientOr404(req.params.id);

  const projectCount = await clientModel.countProjects(client.id);
  if (projectCount > 0) {
    throw new AppError(409, `This client still has ${projectCount} project(s). Delete those first`);
  }

  await clientModel.removeWithAccount(client);
  sendSuccess(res, { id: client.id });
};
