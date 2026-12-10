
import { Router } from "express";

import {
    createProjectController,
    listProjectsController,
    getProjectController,
    updateProjectController,
    deleteProjectController,
} from "./project.controller.js";

const router = Router();

router.post("/", createProjectController);
router.get("/", listProjectsController);
router.get("/:id", getProjectController);
router.patch("/:id", updateProjectController);
router.delete("/:id", deleteProjectController);

export default router;
