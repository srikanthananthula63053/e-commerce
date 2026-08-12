import { Router } from 'express';
import { healthRouter } from './health.routes';
import { authRouter } from './auth.routes';
import { userRouter } from './user.routes';
import { categoryRouter } from './category.routes';
import { productRouter } from './product.routes';
import { uploadRouter } from './upload.routes';
import { cartRouter } from './cart.routes';
import { wishlistRouter } from './wishlist.routes';
import { addressRouter } from './address.routes';
import { orderRouter } from './order.routes';
import { paymentRouter } from './payment.routes';
import { statsRouter } from './stats.routes';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(authRouter);
apiRouter.use(userRouter);
apiRouter.use(categoryRouter);
apiRouter.use(productRouter);
apiRouter.use(uploadRouter);
apiRouter.use(cartRouter);
apiRouter.use(wishlistRouter);
apiRouter.use(addressRouter);
apiRouter.use(orderRouter);
apiRouter.use(paymentRouter);
apiRouter.use(statsRouter);
