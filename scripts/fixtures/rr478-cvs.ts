// RR-478 · invented people, for the DOCX, right-to-left, import and keyword checks. Nobody here is real.
import type { CVData } from "../../src/lib/cv-types";

export const EN: CVData = {
  basics: { fullName: "Sana Malik", role: "Registered Nurse", email: "sana.malik@example.com", phone: "+92 300 0000001", location: "Lahore, Pakistan", linkedIn: "linkedin.com/in/sana-malik-example", summary: "Registered nurse with <strong>six years</strong> on busy surgical wards. Calm with families &amp; exact with notes." },
  experience: [
    { role: "Staff Nurse", company: "Riverside Example Hospital", location: "Lahore, Pakistan", startDate: "Mar 2021", endDate: "", current: true, bullets: ["Cared for <strong>12 patients</strong> a shift on a 30-bed surgical ward.", "Cut missed wound care checks by 40% with a one-page handover sheet.", "Trained 8 new nurses in infection control."] },
    { role: "Junior Nurse", company: "Green Valley Example Clinic", location: "Multan, Pakistan", startDate: "Jun 2018", endDate: "Feb 2021", bullets: ["Took vital signs and gave medication for 25 patients a day.", "Kept care plans up to date in the clinic's records system."] },
  ],
  education: [{ degree: "BSc Nursing", school: "Example University of Health Sciences", location: "Lahore, Pakistan", startDate: "2014", endDate: "2018", notes: "CGPA 3.6 / 4.0" }],
  skills: ["Wound care", "Infection control", "Medication administration", "Care plans", "Vital signs", "Patient education"],
  languages: [{ name: "Urdu", level: "Native" }, { name: "English", level: "C1" }],
  certifications: [{ name: "Basic Life Support", issuer: "Example Heart Association", year: "2024" }],
  awards: [{ title: "Nurse of the Month", issuer: "Riverside Example Hospital", year: "2023" }],
  personal: { dateOfBirth: "14 May 1996", nationality: "Pakistani", maritalStatus: "Married", visaStatus: "Visit visa, transferable", noticePeriod: "30 days", drivingLicence: "Category B", fatherName: "Tariq Malik", idNumber: "00000-0000000-0", address: "12 Example Street, Lahore", signaturePlace: "Lahore", signatureDate: "19.12.2026" },
  references: [{ name: "Dr Ayesha Example", position: "Ward Manager, Riverside Example Hospital", contact: "ayesha@example.com" }],
};

export const UR: CVData = {
  ...EN, language: "ur",
  basics: { ...EN.basics, fullName: "ثناء ملک", role: "رجسٹرڈ نرس", location: "لاہور، پاکستان", summary: "سرجیکل وارڈ میں <strong>چھ سال</strong> کا تجربہ رکھنے والی رجسٹرڈ نرس۔ مریضوں کی دیکھ بھال اور درست ریکارڈ رکھنے میں ماہر۔" },
  experience: [
    { role: "اسٹاف نرس", company: "Riverside Example Hospital", location: "لاہور، پاکستان", startDate: "2021", endDate: "Present", current: true, bullets: ["30 بستروں کے سرجیکل وارڈ میں ہر شفٹ میں 12 مریضوں کی دیکھ بھال کی۔", "8 نئی نرسوں کو انفیکشن کنٹرول کی تربیت دی۔"] },
    { role: "جونیئر نرس", company: "Green Valley Example Clinic", location: "ملتان، پاکستان", startDate: "2018", endDate: "2021", bullets: ["روزانہ 25 مریضوں کو دوائیں دیں اور ان کا معائنہ ریکارڈ کیا۔"] },
  ],
  education: [{ degree: "بی ایس سی نرسنگ", school: "Example University of Health Sciences", location: "لاہور", startDate: "2014", endDate: "2018" }],
  skills: ["زخم کی دیکھ بھال", "انفیکشن کنٹرول", "ادویات کی فراہمی", "مریضوں کی رہنمائی"], languages: [{ name: "اردو", level: "مادری زبان" }, { name: "انگریزی", level: "C1" }],
  certifications: [{ name: "بنیادی لائف سپورٹ", year: "2024" }], awards: undefined,
  personal: { ...EN.personal, nationality: "پاکستانی", maritalStatus: "شادی شدہ", visaStatus: "وزٹ ویزا", noticePeriod: "30 دن", fatherName: "طارق ملک", address: "لاہور", drivingLicence: undefined },
  references: undefined,
};

export const AR: CVData = {
  ...EN, language: "ar",
  basics: { ...EN.basics, fullName: "سناء مالك", role: "ممرضة مسجلة", location: "لاهور، باكستان", summary: "ممرضة مسجلة بخبرة <strong>ست سنوات</strong> في أقسام الجراحة. هادئة مع المرضى وعائلاتهم ودقيقة في التوثيق." },
  experience: [
    { role: "ممرضة", company: "Riverside Example Hospital", location: "لاهور، باكستان", startDate: "2021", endDate: "Present", current: true, bullets: ["رعاية 12 مريضًا في كل نوبة في قسم جراحي يضم 30 سريرًا.", "تدريب 8 ممرضات جديدات على مكافحة العدوى."] },
    { role: "ممرضة مبتدئة", company: "Green Valley Example Clinic", location: "ملتان، باكستان", startDate: "2018", endDate: "2021", bullets: ["إعطاء الأدوية وقياس العلامات الحيوية لـ 25 مريضًا يوميًا."] },
  ],
  education: [{ degree: "بكالوريوس التمريض", school: "Example University of Health Sciences", location: "لاهور", startDate: "2014", endDate: "2018" }],
  skills: ["العناية بالجروح", "مكافحة العدوى", "إعطاء الأدوية", "تثقيف المرضى"], languages: [{ name: "الأردية", level: "اللغة الأم" }, { name: "الإنجليزية", level: "C1" }],
  certifications: [{ name: "الإنعاش الأساسي", year: "2024" }], awards: undefined,
  personal: { ...EN.personal, nationality: "باكستانية", maritalStatus: "متزوجة", visaStatus: "تأشيرة زيارة قابلة للتحويل", noticePeriod: "30 يومًا", drivingLicence: "فئة B", address: "لاهور" }, references: undefined,
};

/** A CV long enough for more than one A4 page. */
export const LONG: CVData = { ...EN, experience: Array.from({ length: 9 }, (_, i) => ({ ...EN.experience[i % 2], company: `Example Employer ${i + 1}`, startDate: String(2017 - i), endDate: String(2018 - i), current: undefined })) };

export const JD = `Staff Nurse, Surgical Ward

About us
We are a friendly 200-bed hospital and an equal opportunity employer. Competitive salary.

Requirements:
- BSc Nursing and a valid nursing licence
- At least 3 years of experience in wound care and infection control
- Experience with IV cannulation and ECG monitoring
- Knowledge of electronic health records
- BLS certification; ACLS is a plus

You will plan patient care, administer medication and mentor junior nurses. You will work with the cardiology team.`;

/** The text of a LinkedIn "Save to PDF" file: side column first, then the profile. */
export const LINKEDIN = `Contact
+92 300 0000001 (Mobile)
omar.example@example.com
www.linkedin.com/in/omar-example-
eng (LinkedIn)
Top Skills
Site Supervision
AutoCAD
Cost Control
Languages
English (Professional Working)
Urdu (Native or Bilingual)
Certifications
Project Management Professional (PMP)
Omar Example
Site Engineer at Example Builders | Roads and bridges
Dubai, United Arab Emirates
Summary
Civil engineer with eight years on road and bridge sites.
I keep sites safe and on time.
Experience
Example Builders LLC
Site Engineer
January 2020 - Present (5 years 12 months)
Dubai, United Arab Emirates
Supervised 60 workers on a 14 km road.
Finished the drainage works three weeks early.
Page 1 of 2
Example Consultants
Junior Civil Engineer
July 2016 - December 2019 (3 years 6 months)
Lahore, Pakistan
Checked drawings for 11 bridges.
Education
Example University of Engineering
Bachelor of Engineering - BE, Civil Engineering · (2012 - 2016)
Page 2 of 2`;
