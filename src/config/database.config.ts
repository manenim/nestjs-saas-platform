export default () => ({
  database: {
    url: process.env.DATABASE_URL ?? '',
    poolSize: Number(process.env.DATABASE_POOL_SIZE ?? 10),
  },
});
