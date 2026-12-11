// My Kubico. Every query runs as the signed-in client (req.db), so RLS limits
// it to their own rows, and is also filtered by their own client id.
import * as projectModel from '../models/project.model.js';
import { AppError, sendSuccess } from '../utils/http.js';

export const me = (req, res) => {
  sendSuccess(res, req.client);
};

export const listProjects = async (req, res) => {
  sendSuccess(res, await projectModel.findAllForClient(req.db, req.client.id));
};

// Another client's project id gives the same 404 as one that doesn't exist.
export const getProject = async (req, res) => {
  const project = await projectModel.findByIdForClient(req.db, req.client.id, req.params.id);
  if (!project) throw new AppError(404, 'Project not found');
  sendSuccess(res, project);
};
