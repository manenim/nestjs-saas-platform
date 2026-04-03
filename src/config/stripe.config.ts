export default () => ({
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
    starterPriceId: process.env.STRIPE_PRICE_STARTER ?? '',
    proPriceId: process.env.STRIPE_PRICE_PRO ?? '',
    enterprisePriceId: process.env.STRIPE_PRICE_ENTERPRISE ?? '',
  },
});
