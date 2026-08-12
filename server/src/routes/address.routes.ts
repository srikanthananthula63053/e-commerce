import { Router } from 'express';
import * as addressController from '../controllers/address.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { createAddressSchema, updateAddressSchema } from '../validators/address.validators';

export const addressRouter = Router();

addressRouter.use(authenticate);

/**
 * @openapi
 * /addresses:
 *   get:
 *     summary: List the current user's addresses
 *     tags: [Addresses]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Addresses, default first }
 */
addressRouter.get('/addresses', addressController.list);

/**
 * @openapi
 * /addresses:
 *   post:
 *     summary: Add an address
 *     tags: [Addresses]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
addressRouter.post('/addresses', validate(createAddressSchema), addressController.create);

/**
 * @openapi
 * /addresses/{id}:
 *   put:
 *     summary: Update an address
 *     tags: [Addresses]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 */
addressRouter.put('/addresses/:id', validate(updateAddressSchema), addressController.update);

/**
 * @openapi
 * /addresses/{id}:
 *   delete:
 *     summary: Delete an address
 *     tags: [Addresses]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Deleted }
 *       404: { description: Not found }
 */
addressRouter.delete('/addresses/:id', addressController.remove);
