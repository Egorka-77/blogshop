const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().isLength({ min: 2 }),
  body('phone').isMobilePhone('any'),
  handleValidationErrors
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').exists(),
  handleValidationErrors
];

const orderValidation = [
  body('email').isEmail().normalizeEmail(),
  body('phone').isMobilePhone('any'),
  body('name').trim().isLength({ min: 2 }),
  body('address').trim().isLength({ min: 5 }),
  body('postalCode').isPostalCode('RU'),
  body('items').isArray({ min: 1 }),
  handleValidationErrors
];

module.exports = {
  registerValidation,
  loginValidation,
  orderValidation
};