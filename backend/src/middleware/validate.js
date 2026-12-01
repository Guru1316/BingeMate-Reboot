export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body ?? {},
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: result.error.issues.map((issue) => issue.message).join(' '),
          details: result.error.issues.map(({ path, message }) => ({ path, message })),
        },
      });
    }

    req.validated = result.data;
    return next();
  };
}
