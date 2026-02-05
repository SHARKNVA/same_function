import sql from "mssql";
import { getPool } from "../libs/db.js";
import { getTime } from "../libs/getTime.js";
export const SearchRPA = async (req, res) => {
  try {
    const pool = await getPool();
    const { RobotName, PCName, PIC } = req.query;

    const result = await pool
      .request()
      .input("RobotName", sql.VarChar, RobotName?.trim() || "")
      .input("PIC", sql.VarChar, PIC?.trim() || "")
      .input("PCName", sql.VarChar, PCName?.trim() || "").query(`
        SELECT A.*, B.*
FROM [${process.env.Database_RPA}].[dbo].[${process.env.Table_ControlRPA}] A
LEFT JOIN [${process.env.Database_RPA}].[dbo].[${process.env.Table_AssignRPA}] B ON A.[RPA_ID] = B.[RPA_ID] 
        WHERE RobotName = @RobotName OR PcName = @PCName OR PIC = @PIC
         ORDER BY A.[RPA_ID] DESC;
      `);

    return res
      .status(200)
      .json({ code: 200, result: "OK", data: result.recordset });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ code: 500, result: "NG", message: "Lỗi hệ thống" });
  }
};

export const RegisterRPA = async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT TOP (100) *
      FROM [${process.env.Database_RPA}].[dbo].[${process.env.Table_ControlRPA}]
      ORDER BY RPA_ID DESC;
    `);

    return res
      .status(200)
      .json({ code: 200, result: "OK", data: result.recordset });
  } catch (error) {
    return res
      .status(500)
      .json({ code: 500, result: "NG", error: error.message });
  }
};

export const AssignRPA = async (req, res) => {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      WITH B_newest AS (
          SELECT 
              B.*,
              ROW_NUMBER() OVER (
                  PARTITION BY B.RPA_ID
                  ORDER BY B.StartTime DESC, B.RunID DESC   
              ) AS rn
          FROM [${process.env.Database_RPA}].[dbo].[${process.env.Table_AssignRPA}] B
      )
      SELECT 
          A.*,
          B.RunID, B.StartTime, B.EndTime, B.Status, B.TriggerType, B.ErrorMessage, B.SentAt, B.Process
      FROM [${process.env.Database_RPA}].[dbo].[${process.env.Table_ControlRPA}] A
      LEFT JOIN B_newest B
             ON A.RPA_ID = B.RPA_ID
            AND B.rn = 1
      ORDER BY B.RUNID DESC
    `);

    // Sử dụng getTime để format lại StartTime và EndTime
    const formattedData = result.recordset.map((item) => ({
      ...item,
      StartTime: item.StartTime ? getTime(item.StartTime) : "N/A",
      EndTime: item.EndTime ? getTime(item.EndTime) : "N/A",
    }));

    return res
      .status(200)
      .json({ code: 200, result: "OK", data: formattedData });
  } catch (error) {
    return res
      .status(500)
      .json({ code: 500, result: "NG", error: error.message });
  }
};

export const addNew = async (req, res) => {
  try {
    const pool = await getPool();
    const {
      RobotName,
      PCName,
      PIC,
      RobotLocation,
      LinkBatFile,
      Version,
      Purpose,
    } = req.query;
    const result = await pool
      .request()
      .input("RobotName", sql.VarChar, RobotName?.trim() || "")
      .input("PIC", sql.VarChar, PIC?.trim() || "")
      .input("PCName", sql.VarChar, PCName?.trim() || "")
      .input("RobotLocation", sql.VarChar, RobotLocation?.trim() || "")
      .input("LinkBatFile", sql.VarChar, LinkBatFile?.trim() || "")
      .input("Version", sql.VarChar, Version?.trim() || "")
      .input("Purpose", sql.VarChar, Purpose?.trim() || "")
      .query(`INSERT INTO [${process.env.Database_RPA}].[dbo].[${process.env.Table_ControlRPA}] 
      (RobotName, PcName, RobotLocation, LinkBatFile, Version, PIC, Purpose, Active)
    SELECT @RobotName, @PCName, @RobotLocation, @LinkBatFile, @Version, @PIC, @Purpose, 1
    WHERE NOT EXISTS (
        SELECT 1 FROM [${process.env.Database_RPA}].[dbo].[${process.env.Table_ControlRPA}] 
        WHERE RobotName = @RobotName 
          AND PcName = @PCName 
          AND Version = @Version
);`);
    return res
      .status(200)
      .json({ code: 200, result: "OK", data: result.recordset });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ code: 500, result: "NG", message: "Lỗi hệ thống" });
  }
};
