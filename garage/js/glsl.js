// เชดเดอร์ที่คำนวณได้ค่าไม่ใช่ตัวเลขแม้พิกเซลเดียว จะถูกแสงฟุ้งลามจนดำทั้งจอบนการ์ดจอจริง
// safe() เปลี่ยน pow และ normalize ให้รับฐานติดลบและเวกเตอร์ศูนย์ได้ ใช้ครอบเชดเดอร์ที่เขียนเองทุกตัว
const DEF = `float pw(float a,float b){ return pow(max(a,1e-5),b); } vec3 pw(vec3 a,vec3 b){ return pow(max(a,vec3(1e-5)),b); }
vec2 nz(vec2 v){ return v/max(length(v),1e-5); } vec3 nz(vec3 v){ return v/max(length(v),1e-5); }
`;
export const safe = s => DEF + s.replace(/\bpow\(/g, 'pw(').replace(/\bnormalize\(/g, 'nz(');
// ตัวกันชั้นสุดท้าย: อ่านภาพแล้วตัดค่าเสียทิ้งก่อนส่งต่อ
export const CLEAN = `vec3 clean(vec3 q,float top){ if(any(isnan(q))||any(isinf(q))) return vec3(0.); return clamp(q,0.,top); }
`;
