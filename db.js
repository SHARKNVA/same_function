import sql from "mssql";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { SERVER_IP, PG_USER, PG_PASSWORD, PG_NAME } = process.env;

// Cấu hình SQL Server
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  options: {
    encrypt: true,
    trustServerCertificate: true,
  },
};

// Cấu hình PostgreSQL
const config_PG = {
  host: SERVER_IP,
  user: PG_USER,
  password: PG_PASSWORD,
  database: PG_NAME,
  port: 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

let mssqlPool;
let pgPool;

export const connectDB = async () => {
  try {
    mssqlPool = await new sql.ConnectionPool(config).connect();
    console.log(" Liên kết SQL Server thành công!");

    pgPool = new pg.Pool(config_PG);

    await pgPool.query("SELECT NOW()");
    console.log(" Liên kết PostgreSQL thành công!");

    return { mssqlPool, pgPool };
  } catch (error) {
    console.error(" Lỗi khi kết nối Database:", error);
    process.exit(1);
  }
};

// Hàm lấy Pool cho SQL Server
export const getPool = async () => {
  if (!mssqlPool) await connectDB();
  return mssqlPool;
};

// Hàm lấy Pool cho PostgreSQL
export const getPGPool = async () => {
  if (!pgPool) await connectDB();
  return pgPool;
};

export { sql, pg };
