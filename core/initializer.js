/**
 * ============================================================
 * ระบบจัดการการเริ่มต้นบริการของระบบ (Service Initializer)
 *
 * Purpose:
 *   ใช้สำหรับลงทะเบียนและเรียกใช้งาน service ต่าง ๆ ของระบบ
 *   ในช่วงที่ระบบกำลังเริ่มทำงาน (System Bootstrap)
 *
 * แนวคิดของระบบนี้:
 *   - แต่ละ service สามารถ "ลงทะเบียนตัวเอง" ผ่าน registerInitializer()
 *   - ระบบจะเก็บรายการ service ทั้งหมดไว้ในตัวแปร initializers
 *   - เมื่อเรียก runInitializers() ระบบจะเริ่ม service ทีละตัวตามลำดับ
 *
 * การทำงานโดยรวม:
 *   1. Service ต่าง ๆ เรียก registerInitializer() เพื่อเพิ่มตัวเองเข้าสู่รายการ
 *   2. เมื่อระบบเริ่มต้น จะเรียก runInitializers()
 *   3. ระบบจะเรียก service.fn() ทีละตัว
 *   4. แจ้งสถานะผ่าน notify() ว่ากำลังเริ่ม / สำเร็จ / ล้มเหลว
 *
 * พฤติกรรมเมื่อเกิดข้อผิดพลาด:
 *   - หาก service ใดเกิด error ระบบจะแจ้งเตือนผ่าน notify()
 *   - จากนั้นจะ throw error เพื่อหยุดการเริ่มต้นระบบทันที
 *
 * หมายเหตุสำคัญ:
 *   - ลำดับการ register จะเป็นลำดับการทำงานของ service
 *   - ใช้สำหรับ service สำคัญ เช่น Database, Cache, Queue, Scheduler
 * ============================================================
 */

const initializers = [];

/**
 * ------------------------------------------------------------
 * registerInitializer(name, fn)
 *
 * หน้าที่:
 *   ใช้สำหรับลงทะเบียน service ที่ต้องการให้เริ่มทำงานตอนระบบ bootstrap
 *
 * Parameters:
 *   name  → ชื่อของ service (ใช้สำหรับแสดงใน notification)
 *   fn    → ฟังก์ชันที่ใช้เริ่ม service นั้น
 *
 * ตัวอย่างการใช้งาน:
 *   registerInitializer("Database", initDatabase)
 *   registerInitializer("Redis", initRedis)
 *
 * เมื่อ register แล้ว service จะถูกเก็บไว้ใน initializers
 * เพื่อรอให้ runInitializers() เรียกใช้งาน
 * ------------------------------------------------------------
 */
export function registerInitializer(name, fn) {
  initializers.push({ name, fn });
}

/**
 * ------------------------------------------------------------
 * runInitializers(notify)
 *
 * หน้าที่:
 *   เริ่มการทำงานของ service ทั้งหมดที่ถูก register ไว้
 *   โดยจะทำงานตามลำดับที่ถูกเพิ่มเข้ามาใน initializers
 *
 * Parameters:
 *   notify → ฟังก์ชันแจ้งเตือนของระบบ (เช่น notifier กลาง)
 *
 * ขั้นตอนการทำงาน:
 *   1. แจ้งเตือนว่ากำลังเริ่ม service
 *   2. เรียกใช้งาน service.fn()
 *   3. ถ้าสำเร็จ → แจ้ง success
 *   4. ถ้าล้มเหลว → แจ้ง error และหยุดระบบ
 *
 * หมายเหตุ:
 *   การใช้ notify ทำให้ระบบสามารถส่งสถานะไปยัง
 *   Dashboard / Admin / Monitoring System ได้
 * ------------------------------------------------------------
 */
export async function runInitializers(notify) {
  for (const service of initializers) {
    try {
      notify({
        type: "info",
        message: `Initializing ${service.name}`
      });

      await service.fn();

      notify({
        type: "success",
        message: `${service.name} initialized`
      });

    } catch (error) {
      notify({
        type: "error",
        message: `${service.name} failed`,
        data: { error: error.message }
      });

      throw error;
    }
  }
}