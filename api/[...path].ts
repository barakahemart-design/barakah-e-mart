import type { Request, Response } from "express";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export default async function handler(req: Request, res: Response) {
  const { getServerlessApp } = require("../dist/server.cjs") as {
    getServerlessApp: () => Promise<import("express").Express>;
  };
  const app = await getServerlessApp();
  app(req, res);
}
