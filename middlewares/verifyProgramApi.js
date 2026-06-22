export function verifyProgramApi(req, res, next) {

  const isBrowser =
    req.headers.accept?.includes("text/html");

  if (isBrowser) {
    return next();
  }

  const programId = req.headers["x-program-id"];
  const programKey = req.headers["x-program-key"];

  if (!programId || !programKey) {

    return res.status(401).json({
      success: false,
      code: "PROGRAM_AUTH_MISSING",
      message: "Program credentials missing"
    });

  }

  next();
}