const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================================
// PAYMENT GATEWAY CONFIGURATION
// Set PAYMENT_MODE = 'stripe' and install `stripe` npm package when going live:
//   const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
// ============================================================================
const PAYMENT_MODE = process.env.PAYMENT_MODE || 'sandbox';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'ADMIN2026';

// Ensure uploads directory exists for uploaded documents
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================================
// MOCK DATABASE & 2026 VISA CATALOG (WITH AGENCY SERVICE FEES)
// ============================================================================

const VISAS_CATALOG = [
  {
    id: 'women-stem-germany',
    title: 'Women in STEM & Opportunity Card (Chancenkarte)',
    country: 'Germany & EU',
    regionCode: 'EU / DE',
    category: 'Women Pathway',
    badge: 'Priority Women Corridor',
    processingTime: '4–8 Weeks',
    agencyFee: 95, // Subsidized Women's Corridor agency assessment & filing fee (USD)
    imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'No job offer needed upfront (12-mo search); €45,934/yr upon STEM Blue Card conversion',
    govFee: '€75 – €100 Visa Fee (Paid directly to consulate)',
    residencyPath: 'Permanent Residency in 21 months (with B1 German) or 27 months (A1)',
    familyRights: 'Full spouse work authorization & dependent residency upon contract activation',
    languageRequirement: 'English (B2) or German (A1+)',
    summary:
      'Accelerated EU mobility and job-seeker pathway connecting qualified women in IT, engineering, healthcare, and teaching—including displaced Afghan professionals—with European employers and mentorship networks.',
    afghanApplicantNote:
      'Preliminary eligibility reviews accept National ID (Tazkira) or expired passports alongside digital degree scans while consular travel documents are coordinated.',
    highlights: [
      '12-month entry permit with legal part-time work (20 hrs/week) while interviewing',
      'Reduced €45,934.20 EU Blue Card salary floor for STEM, IT, and medical shortage roles',
      'Dedicated female relocation mentors & credential recognition guidance (Anabin/ZAB)'
    ],
    eligibilityCriteria: [
      'Recognized Bachelor’s degree or 2+ years formal vocational training (or 3+ years IT experience)',
      'Points-based qualification under Germany’s Skilled Immigration Act (Chancenkarte)',
      'English B2 or German A1 proficiency verified via certificate or university instruction letter',
      'Clean background record & verified relocation plan'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Digital Credential Pre-Check', desc: 'Verify university degree equivalence via Anabin/ZAB guidelines.' },
      { step: '02', title: 'Employer / Mentor Matching', desc: 'Connect with partner tech & healthcare sponsors across Germany.' },
      { step: '03', title: 'Consular Dossier Filing', desc: 'Submit biometric appointment package at designated mission.' },
      { step: '04', title: 'Arrival & Blue Card Conversion', desc: 'Transition to full EU Blue Card residency upon contract start.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['English', 'German'],
    womenFocused: true,
    priorityNationalities: ['Afghanistan', 'Iran', 'Syria', 'Yemen'],
    requiredDocs: [
      { id: 'passport', label: 'Passport or National ID (Tazkira) Copy', hint: 'PDF, JPG, or PNG (expired passports accepted for preliminary review)' },
      { id: 'diploma', label: 'University Degree or Vocational Transcripts', hint: 'Highest completed or in-progress academic records' },
      { id: 'cv', label: 'European-Format Resume / CV', hint: 'Detail technical, clinical, or teaching background' },
      { id: 'statement', label: 'Personal Career & Relocation Statement', hint: 'Brief note outlining career goals and current location' }
    ]
  },
  {
    id: 'canada-empp-women',
    title: 'Canada Skilled Mobility & Women’s Sponsorship (EMPP Track)',
    country: 'Canada',
    regionCode: 'CA',
    category: 'Women Pathway',
    badge: 'Humanitarian + PR Track',
    processingTime: '6–10 Weeks (Priority)',
    agencyFee: 95,
    imageUrl: 'https://images.unsplash.com/photo-1610383410891-b10e887c550c?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'Adapted criteria — Settlement proof-of-funds waivers available via partner NGOs',
    govFee: 'CAD $850 – $1,365 (Fee loans/waivers available for eligible displaced applicants)',
    residencyPath: 'Direct Permanent Residency (PR) upon arrival in Canada',
    familyRights: 'Spouse and dependent children included on same PR application',
    languageRequirement: 'English (CLB 4–7) or French (NCLC 4–7)',
    summary:
      'Modeled on Canada’s Economic Mobility Pathways framework, combining skilled economic selection with adapted criteria for women and displaced professionals facing document or banking barriers.',
    afghanApplicantNote:
      'Adapted assessment accommodations apply when original sealed university transcripts cannot be obtained directly from Afghanistan.',
    highlights: [
      'Direct pathway to Canadian Permanent Residency for you and immediate family',
      'Waivers for standard proof-of-settlement funds through trusted sponsorship partners',
      'Simplified Educational Credential Assessment (ECA) for displaced professionals'
    ],
    eligibilityCriteria: [
      'Minimum high school diploma plus at least 1 year of skilled, trade, or care work experience',
      'Basic-to-intermediate English or French proficiency (flexible assessment options)',
      'Residing outside Canada at time of filing; priority for displaced women professionals',
      'Medical and security clearance during final stage'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Profile & Partner Referral Review', desc: 'Assess eligibility under federal/provincial economic streams.' },
      { step: '02', title: 'Adapted ECA & Employer Match', desc: 'Coordinate alternative credential verification & TEER job matching.' },
      { step: '03', title: 'IRCC Permanent Residence Filing', desc: 'Submit complete electronic application with fee-support options.' },
      { step: '04', title: 'Pre-Arrival & Settlement Onboarding', desc: 'Travel logistics, housing orientation, and SIN registration.' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['English', 'French'],
    womenFocused: true,
    priorityNationalities: ['Afghanistan', 'Sudan', 'Ukraine', 'Myanmar', 'Syria'],
    requiredDocs: [
      { id: 'passport', label: 'Passport, Travel Document, or National ID', hint: 'Clear color scan of identity page' },
      { id: 'education_or_work', label: 'Education Certificate or Work Reference', hint: 'Diploma, certificate, or employer verification letter' },
      { id: 'language_or_bio', label: 'Language Proof or Self-Assessment', hint: 'IELTS/CELPIP/TEF if available, or proficiency declaration' },
      { id: 'cv', label: 'Comprehensive Resume / CV', hint: 'PDF or DOCX' }
    ]
  },
  {
    id: 'eu-blue-card-2026',
    title: 'EU Blue Card (High-Skilled Work Visa)',
    country: 'Germany / Netherlands / France',
    regionCode: 'EU',
    category: 'Work Visa',
    badge: '2026 Threshold Updated',
    processingTime: '4–6 Weeks',
    agencyFee: 249,
    imageUrl: 'https://images.unsplash.com/photo-1685443776110-386200d9047b?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '€50,700/yr standard gross | €45,934.20/yr shortage roles (IT, STEM, Medical)',
    govFee: '€100 – €140 Consular Fee',
    residencyPath: 'Permanent Residency in 21–27 months; intra-EU mobility after 12 months',
    familyRights: 'Immediate spouse open work permit & family reunification without language test',
    languageRequirement: 'English accepted for IT/Tech & multinational roles; local language optional',
    summary:
      'Europe’s premier work and residence title for university-educated specialists and experienced IT professionals holding or seeking high-value employment contracts across EU member states.',
    afghanApplicantNote:
      'Consular processing takes place at designated regional embassies (e.g., Islamabad, Tehran, or Abu Dhabi) with agency appointment coordination.',
    highlights: [
      '2026 statutory thresholds: €50,700 standard or €45,934.20 for shortage/recent graduates',
      'Fastest permanent settlement path in Western Europe (21 months with B1 German)',
      'Spouse receives unrestricted work rights upon arrival'
    ],
    eligibilityCriteria: [
      'Recognized Bachelor’s, Master’s, or PhD degree (or 3+ years verified IT experience)',
      'Qualifying employment offer (minimum 6 months) meeting 2026 EU Blue Card salary floors',
      'Federal Employment Agency (BA) parity check if applying under shortage threshold'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Salary & SOC Parity Audit', desc: 'Verify contract meets 2026 €50,700 / €45,934.20 gross requirement.' },
      { step: '02', title: 'Degree Recognition Check', desc: 'Confirm university listing in Anabin or request ZAB statement.' },
      { step: '03', title: 'Consular Portal Submission', desc: 'File online national visa application and biometric scheduling.' },
      { step: '04', title: 'Residence Title Issuance', desc: 'Collect EU Blue Card residence permit after arrival.' }
    ],
    minEducation: 'bachelor',
    preferredLanguages: ['English', 'German', 'French'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Minimum 6 months validity beyond planned travel' },
      { id: 'diploma', label: 'University Degree Certificate & Transcript', hint: 'Recognized Bachelor’s, Master’s, or PhD' },
      { id: 'cv', label: 'Professional Resume / CV', hint: 'Highlight technical stack, projects, and tenure' },
      { id: 'job_offer', label: 'Signed Employment Contract or Placement Request', hint: 'Contract meeting 2026 Blue Card threshold or agency placement form' }
    ]
  },
  {
    id: 'uk-skilled-healthcare',
    title: 'UK Health & Care / Skilled Worker Visa',
    country: 'United Kingdom',
    regionCode: 'UK',
    category: 'Work Visa',
    badge: 'Fast-Track NHS & Tech',
    processingTime: '3–5 Weeks',
    agencyFee: 219,
    imageUrl: 'https://images.unsplash.com/photo-1746806681357-01b1441bf542?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '£25,000/yr NHS pay-scale roles | £31,300 non-pay-scale health | £41,700 general Skilled Worker',
    govFee: '£324 (Health & Care, IHS Exempt) | £769+ (General Skilled Worker)',
    residencyPath: 'Indefinite Leave to Remain (ILR) after 5 years continuous employment',
    familyRights: 'Eligible for skilled/clinical roles on national pay scales',
    languageRequirement: 'English B1 (IELTS UKVI 4.0+ or OET for medical professionals)',
    summary:
      'Sponsored UK work route with reduced fees and Immigration Health Surcharge exemption for doctors, nurses, allied health specialists, plus general skilled routes for engineers, teachers, and IT.',
    afghanApplicantNote:
      'Female doctors, midwives, nurses, and STEM graduates receive dedicated OET/IELTS UKVI preparation guidance and sponsor-license employer referrals.',
    highlights: [
      'Lower £25,000 salary floor for NHS Agenda for Change clinical positions (e.g., Band 5 nurses)',
      'Zero Immigration Health Surcharge (IHS) under the Health & Care Worker stream',
      '3-week standard Home Office decision window after biometrics'
    ],
    eligibilityCriteria: [
      'Job offer & Certificate of Sponsorship (CoS) from a UK Home Office licensed sponsor',
      'Meets 2026 salary floor (£25,000 national pay scale / £31,300 health / £41,700 general)',
      'Verified English proficiency (IELTS UKVI, OET, or Ecctis-verified English-taught degree)',
      'TB test certificate from an approved clinic (if applicable)'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Sponsor & SOC Code Matching', desc: 'Align profession with eligible UK occupation codes & going rates.' },
      { step: '02', title: 'Language & Licensing Prep', desc: 'Verify IELTS UKVI/OET and NMC/GMC registration if clinical.' },
      { step: '03', title: 'CoS & UKVI Portal Filing', desc: 'Submit Certificate of Sponsorship reference and biometrics.' },
      { step: '04', title: 'eVisa Activation', desc: 'Receive digital UKVI immigration status and travel clearance.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color scan of bio page and any previous UK visas' },
      { id: 'language', label: 'English Proficiency Proof', hint: 'IELTS UKVI, OET, or English-medium degree certificate' },
      { id: 'cv', label: 'Professional CV', hint: 'Include clinical, technical, or educational experience' },
      { id: 'qualifications', label: 'Degrees & Professional Licenses', hint: 'Degree certificate, nursing/medical/teaching credentials' }
    ]
  },
  {
    id: 'uae-green-work-visa',
    title: 'UAE 5-Year Green Visa & Skilled Work Permit',
    country: 'United Arab Emirates',
    regionCode: 'UAE',
    category: 'Work Visa',
    badge: 'Self-Sponsored / Rapid',
    processingTime: '2–3 Weeks',
    agencyFee: 175,
    imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'AED 15,000/mo (~$4,085) for 5-Yr Green Visa | Employer-paid for 2–3 Yr MOHRE Work Visa',
    govFee: 'AED 2,400 – 4,500 (Green Visa) | AED 0 to employee under UAE Labor Law Art. 6',
    residencyPath: '5-year renewable Green Residency with 180-day (6-month) post-expiry grace period',
    familyRights: 'Sponsor spouse, sons (up to age 25), and unmarried daughters',
    languageRequirement: 'English (Arabic advantageous for client-facing roles)',
    summary:
      'High-speed residency and employment gateway to Dubai and Abu Dhabi—featuring the 5-year self-sponsored Green Visa for skilled professionals and zero-income-tax employer-sponsored MOHRE permits.',
    afghanApplicantNote:
      'One of the fastest regional relocation hubs for Afghan professionals and families due to proximity, streamlined ICP smart approvals, and established community support.',
    highlights: [
      'Self-sponsored 5-year Green Residency—not tied to a single employer',
      '6-month (180-day) grace period to transition jobs or renew residency',
      'Zero personal income tax and rapid 14-day digital entry permit issuance'
    ],
    eligibilityCriteria: [
      'Green Visa: Bachelor’s degree + MOHRE Skill Level 1, 2, or 3 classification + AED 15,000/mo salary (or AED 360k/yr freelance income)',
      'Standard Employment Visa: Valid UAE employer offer (no minimum salary floor; employer covers permit fees)',
      'Passport valid for at least 6 months and clean medical fitness clearance upon arrival'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Skill Level & Degree Attestation', desc: 'Prepare MOFA/embassy degree attestation and MOHRE classification.' },
      { step: '02', title: 'Entry Permit via ICP / GDRFA', desc: 'Receive digital 60-day entry permit within 5–10 business days.' },
      { step: '03', title: 'Arrival Medical & Biometrics', desc: 'Complete standard blood/chest screening and Emirates ID biometrics.' },
      { step: '04', title: 'Emirates ID & Family Sponsorship', desc: 'Activate 2-year or 5-year residency and sponsor dependents.' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['English', 'Arabic', 'Dari/Persian'],
    womenFocused: false,
    priorityNationalities: ['Afghanistan', 'Pakistan', 'India', 'Egypt', 'Philippines'],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport Copy', hint: 'Minimum 6 months remaining validity' },
      { id: 'photo', label: 'Digital Passport Photograph', hint: 'High-resolution white background, JPG or PNG' },
      { id: 'cv', label: 'Resume / CV', hint: 'PDF or DOCX' },
      { id: 'diploma', label: 'Highest Education Certificate', hint: 'Bachelor’s degree (for Green Visa) or High School diploma' }
    ]
  },
  {
    id: 'women-academic-corridor',
    title: 'Women’s Academic & Scholarship Corridor (EU / UK / North America)',
    country: 'Germany / Italy / Canada / UK',
    regionCode: 'GLOBAL',
    category: 'Women Pathway',
    badge: 'Tuition Waiver + Stipend',
    processingTime: '5–9 Weeks',
    agencyFee: 75,
    imageUrl: 'https://images.unsplash.com/photo-1741699428519-d43b778f4d3c?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'Blocked account waived when paired with partner scholarship stipends (€934–€1,300/mo)',
    govFee: '€0 – €75 (Often waived for scholarship holders)',
    residencyPath: 'Post-study 18-month job-seeker visa (EU) or 2–3 year PGWP (Canada/UK)',
    familyRights: 'Master’s/PhD fellows eligible for dependent family accompaniment in select EU/CA tracks',
    languageRequirement: 'English (IELTS/Duolingo/MOI) or Bridge Language Program included',
    summary:
      'Structured university and research mobility pathway modeled on international scholarship corridors (DAAD, QSAP, Students Without Borders) empowering women—especially from Afghanistan—to resume higher education with legal part-time work rights.',
    afghanApplicantNote:
      'Specifically supports Afghan female students barred from local universities: accepts alternative academic proof, high school diplomas, and Tazkira/expired passports for initial university placement.',
    highlights: [
      'Full tuition waivers and monthly living stipends via partner universities & foundations',
      'Legal part-time work rights (20 hrs/week) during semesters + full-time during breaks',
      'Pre-degree bridge English or German language bootcamps included'
    ],
    eligibilityCriteria: [
      'Female applicant with high school diploma (for Bachelor’s) or Bachelor’s degree (for Master’s/Research)',
      'Demonstrated academic motivation (previous transcripts or interrupted university enrollment accepted)',
      'Basic-to-intermediate English proficiency (or willingness to complete bridge language term)'
    ],
    stepByStepProcess: [
      { step: '01', title: 'Academic Dossier & Waiver Review', desc: 'Compile transcripts, interrupted study proof, and motivation statement.' },
      { step: '02', title: 'Partner University & Scholarship Match', desc: 'Submit applications to tuition-waiver and corridor universities.' },
      { step: '03', title: 'Acceptance Letter & Visa Filing', desc: 'Use official admission & stipend letter to waive blocked-account funds.' },
      { step: '04', title: 'Campus Arrival & Work Authorization', desc: 'Enroll on campus and activate part-time student employment permit.' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['English', 'German', 'French'],
    womenFocused: true,
    priorityNationalities: ['Afghanistan', 'Iran', 'Sudan', 'Myanmar'],
    requiredDocs: [
      { id: 'passport', label: 'Passport or National ID (Tazkira / ID)', hint: 'Accepted for initial university & corridor eligibility review' },
      { id: 'transcripts', label: 'School / University Transcripts', hint: 'High school diploma, university grades, or enrollment letter' },
{ id: 'statement', label: 'Academic Statement of Purpose', hint: 'Explain your study goals and academic background' }
    ]
  },
  {
    id: 'germany-ausbildung-2026',
    title: 'Germany Dual Vocational Training (Ausbildung §16a AufenthG)',
    country: 'Germany',
    regionCode: 'DE / §16a',
    category: 'Youth & Vocational',
    badge: 'Paid Training • Male & Female',
    processingTime: '6–12 Weeks (After Contract)',
    agencyFee: 115,
    imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '2026 Legal Min: €724/mo (Yr 1) | Nursing/IT Avg: €1,209–€1,490/mo | ≥€1,048 gross waives Blocked Account',
    govFee: '€75 National D Visa Embassy Fee',
    residencyPath: 'Direct transition to §18a Skilled Worker Visa + Permanent Residency in 24 months after graduation',
    familyRights: '20 hrs/week legal side-job allowed; 18-month job-seeker stay upon graduation',
    languageRequirement: 'German B1 (Goethe/telc/ÖSD) for trades/IT/hospitality; B2 recommended for Nursing',
    summary:
      'Germany’s world-renowned 2–3.5 year "earn-while-you-learn" dual apprenticeship for young applicants (ideal ages 18–35, male & female). Combines paid hands-on training at a German company with tuition-free vocational school (Berufsschule) and leads to an IHK/HWK state license.',
    afghanApplicantNote:
      'Open to both young Afghan men and women with a 12th-grade diploma (or equivalent). When your monthly training salary is €1,048+ gross (standard in Nursing, IT, Mechatronics, and Logistics), NO €11,904 blocked bank account is required by the German Embassy.',
    highlights: [
      'Direct dossier dispatch to real IHK/HWK-registered German companies & hospital networks',
      'Zero tuition fees—companies pay you €724 to €1,490+/month from day one',
      'Blocked account waived automatically when training contract pays ≥€1,048 gross/month (2026 §16a rule)'
    ],
    eligibilityCriteria: [
      'Age 18–35 recommended (no strict statutory cap for §16a with a signed Ausbildungsvertrag)',
      'Completed secondary/high school certificate (12th grade / Baccalauria equivalent, German-translated)',
      'Recognized German language certificate at B1 (or A2/B1 in progress with preparatory bridge)',
      'Signed Training Contract (Ausbildungsvertrag) from an accredited German company or hospital'
    ],
    officialPortals: [
      { name: 'Make it in Germany (Official Federal Portal)', url: 'https://www.make-it-in-germany.com/en/study-vocational-training/training-in-germany' },
      { name: 'Bundesagentur für Arbeit (Federal Employment Agency)', url: 'https://www.arbeitsagentur.de/jobsuche/' },
      { name: 'IHK Lehrstellenbörse (Chamber of Industry & Commerce)', url: 'https://www.ihk-lehrstellenboerse.de/' },
      { name: 'Ausbildung.de (Verified German Employer Directory)', url: 'https://www.ausbildung.de/' }
    ],
    partnerEmployers: [
      'Charité / Helios / Vivantes & Regional Care Networks (Pflegefachmann/-frau Nursing)',
      'IHK-Certified IT Systems & Software Houses (Fachinformatiker)',
      'German Automotive, Mechatronics & Industrial Crafts (HWK/IHK Employers)',
      'Accor / Maritim / Hospitality & International Logistics Hubs (DHL/DB Partners)'
    ],
    stepByStepProcess: [
      { step: '01', title: 'German CV & Translation', desc: 'Format your Lebenslauf and translate your school diploma for German HR teams.' },
      { step: '02', title: 'Direct Employer Dispatch', desc: 'Transmit your dossier to hiring IHK/HWK companies & official portals.' },
      { step: '03', title: 'Video Interview & Contract', desc: 'Complete online employer interviews and sign your Ausbildungsvertrag.' },
      { step: '04', title: '§16a Embassy Visa Filing', desc: 'Submit contract + B1 German certificate for National D Visa (€75 fee).' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['German', 'English'],
    womenFocused: false,
    priorityNationalities: ['Afghanistan', 'Iran', 'Pakistan', 'India', 'Morocco', 'Egypt'],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport or National ID (Tazkira)', hint: 'Passport required for final embassy filing; ID accepted for initial company matching' },
      { id: 'school_diploma', label: 'High School Diploma & Transcripts (Zeugnis)', hint: '12th-grade certificate (translated to German or English)' },
      { id: 'german_cert', label: 'German Language Certificate (Goethe / telc / ÖSD)', hint: 'B1 or B2 preferred; upload A2 enrollment proof if still studying' },
      { id: 'cv', label: 'German-Style CV (Lebenslauf) & Motivation Letter', hint: 'PDF or DOCX detailing school, skills, and chosen trade' }
    ]
  },
  {
    id: 'australia-482-sid',
    title: 'Australia Skills in Demand Visa (Subclass 482 — 2026)',
    country: 'Australia',
    regionCode: 'AU / 482',
    category: 'Work Visa',
    badge: '2026 CSIT Indexed',
    processingTime: '8–16 Weeks',
    agencyFee: 265,
    imageUrl: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'AUD $79,423/yr Core Skills (CSIT, eff. July 2026) | AUD $146,576/yr Specialist Skills',
    govFee: 'AUD $4,015 Main Applicant Charge',
    residencyPath: 'Employer-sponsored Subclass 186 (TRT) Permanent Residency after 2 years',
    familyRights: 'Spouse receives full unrestricted work rights; children eligible for schooling',
    languageRequirement: 'IELTS 5.0+ (or PTE Academic 36+ / TOEFL equivalent)',
    summary:
      'Australia’s flagship employer-sponsored work visa featuring the Core Skills (456 CSOL occupations) and Specialist Skills streams, offering up to 4 years stay and a clear 2-year bridge to Permanent Residency.',
    afghanApplicantNote:
      'Strong demand in civil engineering, healthcare, trades, and IT; offshore skills assessments (TRA / ACS / VETASSESS) are coordinated prior to nomination.',
    highlights: [
      'Updated July 2026 Core Skills threshold: AUD $79,423/yr (or market rate)',
      'Only 1 year of relevant work experience required in the past 5 years',
      'Direct Subclass 186 Permanent Residency transition after 2 years with sponsor'
    ],
    eligibilityCriteria: [
      'Job offer & nomination from an approved Australian Standard Business Sponsor',
      'At least 1 year of relevant full-time work experience within the last 5 years',
      'Occupation listed on Australia’s Core Skills Occupation List (CSOL) or Specialist stream',
      'IELTS / PTE English score and applicable skills assessment'
    ],
    stepByStepProcess: [
      { step: '01', title: 'CSOL & Salary Audit', desc: 'Verify occupation code and AUD $79,423+ threshold compliance.' },
      { step: '02', title: 'Skills Assessment', desc: 'Complete ACS, Engineers Australia, or TRA credential check if required.' },
      { step: '03', title: 'Sponsor Nomination', desc: 'Employer lodges Subclass 482 nomination with Home Affairs.' },
      { step: '04', title: 'Visa Grant & Arrival', desc: 'Receive 4-year work visa with full family inclusion.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color scan of bio page' },
      { id: 'qualifications', label: 'Degree / Trade Qualifications & Employment References', hint: 'Proof of 1+ year relevant work experience' },
      { id: 'language', label: 'English Test Score (IELTS / PTE)', hint: 'Valid score report' },
      { id: 'cv', label: 'Detailed Resume / CV', hint: 'Include employment dates and duties' }
    ]
  },
  {
    id: 'portugal-d8-nomad',
    title: 'Portugal D8 Digital Nomad & Remote Work Visa',
    country: 'Portugal (EU / Schengen)',
    regionCode: 'PT / D8',
    category: 'Work Visa',
    badge: 'Remote Income €3,680/mo',
    processingTime: '4–8 Weeks',
    agencyFee: 195,
    imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '€3,680/month gross remote income (4 × €920 Portuguese 2026 minimum wage)',
    govFee: '€90 Consular Visa Fee + €170 AIMA Residence Card',
    residencyPath: '2-year AIMA residence permit (renewable for 3 yrs); Permanent Residency in 5 years',
    familyRights: 'Spouse (+50% income) and dependent children (+30%) eligible under Residence track',
    languageRequirement: 'No Portuguese test required for initial D8 visa',
    summary:
      'Designed for remote software engineers, designers, consultants, and freelancers employed by companies or clients outside Portugal who want legal EU/Schengen residency.',
    afghanApplicantNote:
      'Ideal for remote tech freelancers and contractors already earning USD/EUR abroad who seek a welcoming EU base with Schengen mobility.',
    highlights: [
      '2026 statutory income benchmark: €3,680/month proven over last 3 months',
      'Full Schengen Area travel freedom and pathway to EU Permanent Residency in 5 years',
      'Covers both salaried remote employees and independent freelancers'
    ],
    eligibilityCriteria: [
      'Remote employment contract or freelance service agreements with non-Portuguese entities',
      'Average monthly income of at least €3,680 over the past 3 months',
      'Clean criminal record certificate, health insurance, and 12-month Portuguese lease/accommodation'
    ],
    stepByStepProcess: [
      { step: '01', title: 'NIF Tax ID & Bank Setup', desc: 'Obtain Portuguese tax number (NIF) and verify remote income statements.' },
      { step: '02', title: 'Consular D8 Filing', desc: 'Submit employment proof, bank statements, and accommodation at VFS/Consulate.' },
      { step: '03', title: '120-Day Entry Visa', desc: 'Travel to Portugal upon consular approval.' },
      { step: '04', title: 'AIMA Residence Card', desc: 'Complete biometrics in Portugal for 2-year renewable residence card.' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Valid for at least 3 months beyond visa period' },
      { id: 'income_proof', label: '3 Months Bank Statements & Remote Contract', hint: 'Showing ≥€3,680/month remote earnings' },
      { id: 'cv', label: 'Professional CV / Portfolio', hint: 'PDF format' }
    ]
  },
  {
    id: 'canada-express-entry-2026',
    title: 'Canada Express Entry (FSW & Healthcare/STEM Draws)',
    country: 'Canada',
    regionCode: 'CA / EE',
    category: 'Work Visa',
    badge: 'Direct PR Pathway',
    processingTime: '6 Months (IRCC Standard)',
    agencyFee: 245,
    imageUrl: 'https://images.unsplash.com/photo-1494500764479-0c8f2919a3d8?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'CAD $15,263 settlement funds (single applicant) unless holding valid Canadian job offer',
    govFee: 'CAD $1,590 (Includes Right of Permanent Residence Fee)',
    residencyPath: 'Direct Canadian Permanent Residency (PR) upon landing; citizenship after 3 years',
    familyRights: 'Full PR status for spouse and dependent children on same application',
    languageRequirement: 'CLB 7+ (IELTS General 6.0 in each band) or French NCLC 7+',
    summary:
      'Canada’s primary federal points-based immigration system for skilled professionals in Healthcare, STEM, Trades, and Management (replacing paused caregiver pilots with active Express Entry category-based draws).',
    afghanApplicantNote:
      'Nurses, doctors, pharmacy/lab technicians, and software engineers benefit from lower CRS cut-offs in IRCC’s 2026 category-based selection draws.',
    highlights: [
      'Direct Permanent Residency—no temporary work permit required first',
      'Targeted lower-CRS draws for Healthcare, STEM, Trades, and French speakers',
      'Transparent 6-month IRCC electronic processing after Invitation to Apply (ITA)'
    ],
    eligibilityCriteria: [
      'At least 1 year of continuous full-time skilled work (TEER 0, 1, 2, or 3) in the last 10 years',
      'CLB 7 minimum in English or French across reading, writing, listening, and speaking',
      'Educational Credential Assessment (WES/ICAS) and minimum 67/100 FSW selection points'
    ],
    stepByStepProcess: [
      { step: '01', title: 'CRS & ECA Evaluation', desc: 'Calculate Comprehensive Ranking System score and submit WES degree check.' },
      { step: '02', title: 'Express Entry Pool Entry', desc: 'Register official IRCC profile for general and category-based draws.' },
      { step: '03', title: 'ITA & Electronic PR Filing', desc: 'Upload police clearances, medicals, and reference letters within 60 days.' },
      { step: '04', title: 'Confirmation of PR (CoPR)', desc: 'Receive landing authorization and Canadian Permanent Resident card.' }
    ],
    minEducation: 'bachelor',
    preferredLanguages: ['English', 'French'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Clear scan of identity and stamp pages' },
      { id: 'language', label: 'IELTS General / CELPIP / TEF Results', hint: 'CLB 7+ recommended' },
      { id: 'diploma', label: 'University Degree & ECA Report', hint: 'Degree certificate (WES report if completed)' },
{ id: 'cv', label: 'Work History Reference Letters & CV', hint: 'Showing TEER 0–3 duties and hours' }
    ]
  },
  {
    id: 'germany-ausbildung-search-17',
    title: 'Germany Ausbildung Place Search Visa (§17 AufenthG)',
    country: 'Germany',
    regionCode: 'DE / §17',
    category: 'Youth & Vocational',
    badge: 'No Contract Needed • Under 35',
    processingTime: '4–8 Weeks',
    agencyFee: 110,
    imageUrl: 'https://images.unsplash.com/photo-1558591857-c1d964f6028c?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '2026 Blocked Account: €1,091/month (€9,819 for 9 months) + 20 hrs/wk side-job allowed',
    govFee: '€75 National D Visa Embassy Fee',
    residencyPath: 'Direct in-country switch to §16a Ausbildung permit -> §18a Skilled Worker -> PR in 24 mos',
    familyRights: '20 hrs/week part-time work + up to 2 weeks trial training permitted during search',
    languageRequirement: 'German B1 Certified (Goethe / telc / ÖSD)',
    summary:
      'Allows young applicants under age 35 with B1 German and university-entrance schooling to travel to Germany for up to 9 months without a prior contract to interview in person and secure a paid Ausbildung placement.',
    afghanApplicantNote:
      'Ideal for young Afghan graduates (under 35) who have already passed German B1 and want to attend direct company trial weeks in Germany.',
    highlights: [
      'Up to 9 months in Germany to secure an Ausbildung contract on the ground',
      'Legal right to work 20 hours/week plus 2-week trial shifts at German companies',
      'Convert directly to §16a paid Ausbildung residency inside Germany without leaving'
    ],
    eligibilityCriteria: [
      'Applicant must be under 35 years of age at the time of visa application',
      'School-leaving certificate qualifying for higher education (12th grade Baccalauria / Abitur equiv.)',
      'Certified German B1 proficiency (Goethe, telc, or ÖSD)',
      '2026 proof of livelihood: €1,091/month blocked account (Sperrkonto) or Verpflichtungserklärung'
    ],
    officialPortals: [
      { name: 'Make it in Germany (§17 Training Search)', url: 'https://www.make-it-in-germany.com/en/visa-residence/types/training' },
      { name: 'IHK Lehrstellenbörse (Apprenticeship Search)', url: 'https://www.ihk-lehrstellenboerse.de/' },
      { name: 'Bundesagentur für Arbeit (Training Places)', url: 'https://www.arbeitsagentur.de/jobsuche/' }
    ],
    stepByStepProcess: [
      { step: '01', title: 'School & B1 Verification', desc: 'Verify higher-ed entrance eligibility and Goethe/telc B1 certificate.' },
      { step: '02', title: 'Blocked Account Setup', desc: 'Open German Sperrkonto (€1,091/mo) or obtain sponsor commitment.' },
      { step: '03', title: '§17 Embassy D-Visa Filing', desc: 'Submit 9-month search visa package at German Mission (€75 fee).' },
      { step: '04', title: 'In-Person Interviews & §16a Switch', desc: 'Sign Ausbildungsvertrag in Germany and switch permit locally.' }
    ],
    minEducation: 'highschool',
    preferredLanguages: ['German', 'English'],
    womenFocused: false,
    priorityNationalities: ['Afghanistan', 'Iran', 'Pakistan', 'India', 'Morocco'],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Minimum 12 months validity' },
      { id: 'school_diploma', label: '12th-Grade / University-Entrance Diploma', hint: 'Translated and certified copy' },
      { id: 'german_cert', label: 'German B1 Certificate', hint: 'Goethe-Zertifikat B1, telc B1, or ÖSD B1' },
      { id: 'cv', label: 'German CV (Lebenslauf) & Search Plan', hint: 'Target trades and cities in Germany' }
    ]
  },
  {
    id: 'germany-recognition-16d',
    title: 'Germany Recognition Partnership Visa (§16d Abs. 3 AufenthG)',
    country: 'Germany',
    regionCode: 'DE / §16d',
    category: 'Youth & Vocational',
    badge: 'Work First • German A2',
    processingTime: '5–9 Weeks',
    agencyFee: 185,
    imageUrl: 'https://images.unsplash.com/photo-1705129472480-2145aecb9aaa?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'No fixed statutory salary floor—local market / collective agreement (Tarifvertrag) wage from Day 1',
    govFee: '€75 National Visa Fee (€411 optional §81a Fast-Track)',
    residencyPath: '1-year permit extendable up to 3 years -> converts to §18a/§18b Skilled Worker + PR',
    familyRights: 'Full-time paid work + up to 20 hrs/wk side job during recognition process',
    languageRequirement: 'German A2 Minimum (CEFR) — lower than B1 required for Ausbildung!',
    summary:
      'Enter Germany and start working immediately in a qualified role while your foreign vocational diploma or degree goes through official German recognition (Anerkennung) alongside your employer.',
    afghanApplicantNote:
      'Major advantage for skilled tradespeople, technicians, and nurses with A2 German whose foreign diplomas have not yet received German equivalence.',
    highlights: [
      'Requires only German A2 to enter and begin paid employment immediately',
      'Complete official credential recognition inside Germany with employer support',
      'Valid up to 3 years while bridging practical or theoretical gaps'
    ],
    eligibilityCriteria: [
      'State-recognized 2+ year vocational training certificate or foreign university degree',
      'Positive ZAB statement confirming formal training in home country',
      'German language certificate at minimum A2 level',
      'Qualified German job offer + written Recognition Partnership agreement with employer'
    ],
    officialPortals: [
      { name: 'Anerkennung in Deutschland (Official Portal)', url: 'https://www.anerkennung-in-deutschland.de/html/en/skilled-workers.php' },
      { name: 'Make it in Germany (§16d Recognition Partnership)', url: 'https://www.make-it-in-germany.com/en/visa-residence/skilled-immigration-act' }
    ],
    stepByStepProcess: [
      { step: '01', title: 'ZAB Qualification Check', desc: 'Confirm 2+ year home-country vocational or degree recognition.' },
      { step: '02', title: 'Employer Partnership Contract', desc: 'Match with German employer willing to co-sign §16d(3) recognition.' },
      { step: '03', title: 'BA & §16d Visa Filing', desc: 'Submit A2 certificate, job offer, and partnership agreement.' },
      { step: '04', title: 'On-the-Job Recognition -> §18a', desc: 'Receive full German equivalence and convert to skilled worker residency.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['German', 'English'],
    womenFocused: false,
    priorityNationalities: ['Afghanistan', 'Iran', 'Turkey', 'Pakistan', 'Egypt'],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color scan of bio page' },
      { id: 'diploma', label: 'Vocational Diploma (2+ Yrs) or University Degree', hint: 'With subjects and training hours' },
      { id: 'german_cert', label: 'German A2 (or Higher) Certificate', hint: 'Goethe / telc / ÖSD' },
      { id: 'cv', label: 'Detailed Work History & German CV', hint: 'PDF or DOCX' }
    ]
  },
  {
    id: 'germany-chancenkarte-20a',
    title: 'Germany Opportunity Card (§20a Chancenkarte — Open Track)',
    country: 'Germany',
    regionCode: 'DE / §20a',
    category: 'Work Visa',
    badge: 'Points-Based • Male & Female',
    processingTime: '4–8 Weeks',
    agencyFee: 165,
    imageUrl: 'https://images.unsplash.com/photo-1781860875796-c36afa975468?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'No job offer needed; 2026 proof of funds: €1,091/mo (€13,092/yr Sperrkonto) or German sponsor',
    govFee: '€75 National D Visa Fee',
    residencyPath: '12-month job-seeker stay -> converts locally to EU Blue Card or §18a/b work permit',
    familyRights: 'Legal part-time work (20 hrs/week) + unlimited 2-week employer trial periods',
    languageRequirement: 'Basic German (A1) OR English (B2) required as entry baseline',
    summary:
      'Germany’s points-based immigration card open to all qualified men and women worldwide—allowing 12 months in Germany to find skilled employment without a prior job offer.',
    afghanApplicantNote:
      'Applicants with English B2 (or German A1) plus 6+ points across degree/vocational training, age under 35, and 2–5 years experience qualify without an upfront sponsor.',
    highlights: [
      'Enter Germany for 12 months with zero upfront job offer required',
      'Qualify either via Anabin-recognized degree OR scoring 6+ Chancenkarte points',
      'Work up to 20 hours/week legally while interviewing for full-time roles'
    ],
    eligibilityCriteria: [
      'University degree OR at least 2 years formal state-recognized vocational training',
      'Minimum German A1 OR English B2 certificate (mandatory baseline)',
      'Either full German recognition OR at least 6 points (age, experience, language, shortage field)',
      '2026 financial proof of €1,091/month (€13,092/year) via blocked account or Verpflichtungserklärung'
    ],
    officialPortals: [
      { name: 'Make it in Germany (Opportunity Card Self-Check)', url: 'https://www.make-it-in-germany.com/en/visa-residence/opportunity-card' },
      { name: 'Consular Services Portal (Germany)', url: 'https://digital.diplo.de/' }
    ],
    stepByStepProcess: [
      { step: '01', title: '§20a Points & Anabin Audit', desc: 'Calculate official Chancenkarte points and degree status.' },
      { step: '02', title: 'Blocked Account / Sponsor Proof', desc: 'Arrange €13,092 Sperrkonto or German commitment declaration.' },
      { step: '03', title: 'Consular D-Visa Submission', desc: 'File Opportunity Card dossier at German Embassy/VFS.' },
      { step: '04', title: 'Arrival & Job Conversion', desc: 'Work part-time, interview locally, and convert to Blue Card / §18.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['English', 'German'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Minimum 15 months validity recommended' },
      { id: 'diploma', label: 'Degree or 2-Year Vocational Certificate', hint: 'With transcripts' },
      { id: 'language', label: 'English B2 or German A1+ Certificate', hint: 'IELTS/TOEFL or Goethe/telc' },
      { id: 'cv', label: 'European-Format CV', hint: 'Highlighting work experience in last 5–7 years' }
    ]
  },
  {
    id: 'ireland-critical-skills-2026',
    title: 'Ireland Critical Skills Employment Permit (CSEP — 2026)',
    country: 'Ireland (EU)',
    regionCode: 'IE / CSEP',
    category: 'Work Visa',
    badge: '2026 €40,904 Threshold',
    processingTime: '5–10 Weeks',
    agencyFee: 235,
    imageUrl: 'https://images.unsplash.com/photo-1776109205730-44590895cc68?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: '€40,904/yr (eff. 1 March 2026) | €36,848/yr recent Irish grads | €68,911 general route',
    govFee: '€1,000 DETE Permit Fee (90% refunded if refused) + €300 IRP Registration',
    residencyPath: 'Stamp 4 open work permission after just 21 months; citizenship eligibility after 5 years',
    familyRights: 'Immediate family reunification; spouse receives Stamp 1G unrestricted work rights',
    languageRequirement: 'No formal English test required for Employment Permit stage',
    summary:
      'Ireland’s flagship fast-track permit for IT engineers, healthcare professionals, scientists, and finance specialists—requiring no Labour Market Needs Test and granting Stamp 4 open residency after 21 months.',
    afghanApplicantNote:
      'English-speaking EU tech & pharma hub; spouse receives automatic Stamp 1G permission to work in Ireland without needing a separate employment permit.',
    highlights: [
      'Updated March 2026 floor: €40,904/yr for Critical Skills Occupations List roles',
      'No Labour Market Needs Test and no mandatory IELTS test at permit stage',
      'Fastest open-market transition (Stamp 4) in 21 months + immediate spouse work rights'
    ],
    eligibilityCriteria: [
      '2-year minimum job offer from an Irish-registered employer in an eligible Critical Skills role',
      'Annual gross salary of €40,904+ with relevant degree (or €68,911+ without degree)',
      'Clean police clearance and valid entry visa (for visa-required nationals)'
    ],
    officialPortals: [
      { name: 'Ireland DETE Critical Skills Permit Portal', url: 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/' }
    ],
    stepByStepProcess: [
      { step: '01', title: 'SOC Occupation & €40,904 Audit', desc: 'Confirm role appears on Ireland’s 2026 Critical Skills List.' },
      { step: '02', title: 'DETE Online Permit Filing', desc: 'Lodge Employment Permit application (90% fee refund protection).' },
      { step: '03', title: 'Irish Entry Visa (D-Work)', desc: 'Apply for entry visa at Irish Embassy/VFS once permit issues.' },
      { step: '04', title: 'IRP Registration & Stamp 4', desc: 'Register in Dublin/regional office and upgrade to Stamp 4 at 21 mos.' }
    ],
    minEducation: 'bachelor',
    preferredLanguages: ['English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color copy of bio page' },
      { id: 'diploma', label: 'Relevant University Degree', hint: 'Bachelor’s or Master’s certificate' },
      { id: 'cv', label: 'Technical / Professional CV', hint: 'PDF or DOCX' },
      { id: 'job_offer', label: '2-Year Job Offer or Employer Placement Form', hint: 'Showing ≥€40,904/yr salary' }
    ]
  },
  {
    id: 'austria-rwr-card-2026',
    title: 'Austria Red-White-Red Card (Shortage & Key Workers — 2026)',
    country: 'Austria (EU)',
    regionCode: 'AT / RWR',
    category: 'Work Visa',
    badge: '64 Shortage Trades',
    processingTime: '6–10 Weeks',
    agencyFee: 215,
    imageUrl: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'Shortage Trades: Collective Agreement (~€2,685–€3,227/mo) | Other Key Workers: €3,465/mo (2026)',
    govFee: '€218 Residence Permit Fee',
    residencyPath: '24-month card -> upgrades to unrestricted Red-White-Red Card Plus after 21 months',
    familyRights: 'Spouse and minor children eligible for Red-White-Red Card Plus with full work access',
    languageRequirement: 'German A2–B1 or English earns points (no single mandatory test for tech/trades)',
    summary:
      'Austria’s transparent points-based work & residence permit covering 64 nationwide shortage occupations in engineering, healthcare, construction trades, IT, and hospitality.',
    afghanApplicantNote:
      'Excellent alternative to Germany for German-speaking tradespeople, nurses, welders, electricians, and engineers—55/90 points required for shortage occupations.',
    highlights: [
      'Expanded 2026 list of 64 nationwide shortage occupations (no labor market test delays)',
      '55 of 90 points required for trades/shortage roles; 70 of 100 for Very Highly Qualified 6-mo search',
      'Upgrade to open labor market Red-White-Red Card Plus after 21 months of employment'
    ],
    eligibilityCriteria: [
      'Completed vocational training or university degree matching one of Austria’s 64 shortage roles (or Key Worker)',
      'Minimum 55/90 points across training, experience, German/English skills, and age',
      'Binding Austrian job offer meeting 2026 collective agreement or €3,465/mo key-worker floor'
    ],
    officialPortals: [
      { name: 'Migration.gv.at (Official Austrian Gov Portal)', url: 'https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/' },
      { name: 'AMS Austria Shortage Occupations List', url: 'https://www.ams.at/' }
    ],
    stepByStepProcess: [
      { step: '01', title: 'AMS Shortage & Points Check', desc: 'Score 55+ points (or 70+ for Very Highly Qualified job seeker).' },
      { step: '02', title: 'Degree / Trade Translation', desc: 'Apostille and German-translate qualification certificates.' },
      { step: '03', title: 'Employer / Embassy Filing', desc: 'Submit RWR application to Austrian Magistrate/Embassy (€218).' },
      { step: '04', title: '24-Month RWR Card -> Plus', desc: 'Work in Austria and transition to unrestricted RWR Plus at 21 mos.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['German', 'English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color scan' },
      { id: 'diploma', label: 'Vocational / Trade or University Certificate', hint: 'With German translation if available' },
      { id: 'language', label: 'German or English Proof (If Available)', hint: 'Adds up to 15 points (German B1) or 10 points (English)' },
      { id: 'cv', label: 'Work Experience Certificates & CV', hint: 'Proving prior years in occupation' }
    ]
  },
  {
    id: 'nz-aewv-2026',
    title: 'New Zealand Accredited Employer Work Visa (AEWV — 2026)',
    country: 'New Zealand',
    regionCode: 'NZ / AEWV',
    category: 'Work Visa',
    badge: '2-Yr Exp • Market Rate',
    processingTime: '4–8 Weeks',
    agencyFee: 230,
    imageUrl: 'https://images.unsplash.com/photo-1595125990323-885cec5217ff?auto=format&fit=crop&w=1000&q=80',
    salaryRequirement: 'AEWV pays NZ Market Rate (no median floor); Residence/Partner rights tied to NZD $35.00/hr (Mar 2026)',
    govFee: 'NZD $1,540 Immigration NZ Visa Fee',
    residencyPath: 'Green List Tier 1 (Straight to Residence) or Tier 2 / Skilled Migrant 6-Point Residence (24 mos)',
    familyRights: 'Partner work rights available for ANZSCO Level 1–3 roles earning ≥NZD $28.00–$35.00/hr',
    languageRequirement: 'English required for Skill Level 4–5 roles (IELTS 4.0+); IELTS 6.5 for residence tracks',
    summary:
      'Employer-sponsored work visa with 3–5 year duration across healthcare, construction, engineering, hospitality, and IT—requiring only 2 years of relevant experience under updated 2026 rules.',
    afghanApplicantNote:
      'Lowered 2-year experience threshold (down from 3 years) and market-rate pay rules make New Zealand highly accessible for skilled trades and healthcare workers.',
    highlights: [
      'Experience requirement reduced to just 2 years (or NZQCF Level 4+ qualification)',
      'Up to 5 years visa duration for ANZSCO Skill Level 1–3 & Green List occupations',
      'Clear 2026 Residence pathways via Green List Tier 1/2 and Skilled Migrant Category'
    ],
    eligibilityCriteria: [
      'Job offer and Job Check token from an Immigration NZ Accredited Employer',
      'At least 2 years of relevant work experience OR a recognized Level 4+ qualification',
      'Meets New Zealand market pay rate, character, and medical checks'
    ],
    officialPortals: [
      { name: 'Immigration New Zealand (AEWV Official Guide)', url: 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/accredited-employer-work-visa' }
    ],
    stepByStepProcess: [
      { step: '01', title: 'ANZSCO & Green List Check', desc: 'Verify skill level and Green List Tier 1/2 residence eligibility.' },
      { step: '02', title: 'Accredited Employer Job Check', desc: 'Receive Employer Job Token and signed employment agreement.' },
      { step: '03', title: 'INZ Online AEWV Lodgement', desc: 'Upload experience proof, police clearance, and medicals.' },
      { step: '04', title: 'Arrival & Residence Bridge', desc: 'Begin work in NZ and file Green List / SMC residence.' }
    ],
    minEducation: 'diploma',
    preferredLanguages: ['English'],
    womenFocused: false,
    priorityNationalities: [],
    requiredDocs: [
      { id: 'passport', label: 'Valid Passport', hint: 'Color scan of bio page' },
      { id: 'qualifications', label: 'Qualifications or 2+ Yrs Work Reference Letters', hint: 'Payslips, tax records, or employer letters' },
      { id: 'cv', label: 'Detailed CV', hint: 'Highlighting ANZSCO-aligned duties' }
    ]
  }
];

const PORTAL_UPDATES = [
  {
    id: 'upd-1',
    tag: 'Germany Ausbildung 2026',
    title: 'Paid Vocational Training & €0 Blocked Account Rule',
    detail: '2026 Ausbildung minimum pay starts at €724/mo (Nursing & IT pay €1,209–€1,490/mo). Contracts paying ≥€1,048 gross waive the German embassy blocked account.'
  },
  {
    id: 'upd-2',
    tag: 'EU & UK 2026',
    title: 'Updated Blue Card (€50.7k) & UK NHS (£25k) Floors',
    detail: 'Germany EU Blue Card shortage threshold stands at €45,934.20/yr; UK NHS pay-scale clinical workers retain the protected £25,000 floor.'
  },
  {
    id: 'upd-3',
    tag: 'Australia & Portugal 2026',
    title: 'Australia 482 ($79.4k AUD) & Portugal D8 (€3,680/mo)',
    detail: 'Australia’s July 2026 Core Skills threshold is AUD $79,423/yr; Portugal’s D8 remote work income threshold is €3,680/month.'
  }
];

const PORTAL_FAQS = [
  {
    q: 'Can Afghan women apply if their passport is expired or they do not yet have one?',
    a: 'Yes, for our initial eligibility screening and university/scholarship corridor matching, you can upload your National ID (Tazkira) or an expired passport. Our case specialists will then advise on regional consular passport renewal or humanitarian travel document steps.'
  },
  {
    q: 'What does the Visa Card agency fee cover?',
    a: 'The agency assessment & filing fee covers automated credential auditing, 1-on-1 immigration specialist review, employer/sponsor packet preparation, and encrypted dossier storage. Official embassy/consulate government fees are paid directly to the respective government portal at appointment time.'
  },
  {
    q: 'Are there fee waivers or discounts for displaced women applicants?',
    a: 'Yes. Women’s Corridor programs already carry a subsidized rate ($75–$95), and eligible applicants can apply promo code WOMEN50 (50% relief) or RELIEF100 (full agency fee waiver) during checkout.'
  },
  {
    q: 'Is my Visa or Mastercard information stored on your servers?',
    a: 'No. In compliance with PCI-DSS standards, full card numbers and CVV codes are never transmitted to or stored on our database. Only the masked last 4 digits, card brand, and transaction token are recorded on your receipt.'
  }
];

const SOCIAL_PROOF = {
  metrics: [
    { value: '4,820+', label: 'Visa & Mobility Dossiers Processed', sub: 'Across EU, UK, Canada, Australia & UAE' },
    { value: '94.2%', label: 'First-Pass Compliance Approval', sub: 'Audited against 2026 consular checklists' },
    { value: '340+', label: 'Partner Employers & IHK/HWK Hosts', sub: 'Direct apprenticeship & skilled placement' },
    { value: '4.9 / 5.0', label: 'Verified Applicant Rating', sub: 'Based on 1,140 post-arrival reviews' }
  ],
  partners: [
    {
      name: 'Make it in Germany',
      role: 'Federal Portal for Skilled Workers & Ausbildung',
      country: 'Germany (Federal Gov)',
      url: 'https://www.make-it-in-germany.com/en/',
      verifyNote: 'Official Federal Government Portal'
    },
    {
      name: 'IHK Lehrstellenbörse',
      role: 'Chamber of Industry & Commerce Apprenticeships',
      country: 'Germany (IHK)',
      url: 'https://www.ihk-lehrstellenboerse.de/',
      verifyNote: 'Verifiable Public Chamber Registry'
    },
    {
      name: 'Bundesagentur für Arbeit',
      role: 'Federal Employment Agency Job & Training Exchange',
      country: 'Germany (BA)',
      url: 'https://www.arbeitsagentur.de/',
      verifyNote: 'Official Labour Authority'
    },
    {
      name: 'UK Register of Licensed Sponsors',
      role: 'Home Office Worker & Health Sponsor Lookup',
      country: 'United Kingdom (GOV.UK)',
      url: 'https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers',
      verifyNote: 'Daily Updated Home Office CSV'
    },
    {
      name: 'DAAD Scholarship Database',
      role: 'German Academic Exchange Service Grants',
      country: 'Germany (DAAD)',
      url: 'https://www.daad.de/en/',
      verifyNote: 'Official Higher-Ed Funding Body'
    },
    {
      name: 'IRCC Express Entry Portal',
      role: 'Canadian Federal Skilled & Healthcare Immigration',
      country: 'Canada (Canada.ca)',
      url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html',
      verifyNote: 'Official Government of Canada Portal'
    }
  ],
  caseStudies: [
    {
      caseId: 'CASE-2026-DE-104',
      title: 'Afghan Nursing Trainee Placed in Munich Hospital (§16a)',
      route: 'Herat to Munich, Germany',
      program: 'Germany Ausbildung (§16a AufenthG)',
      duration: '11 Weeks (Contract to Visa Stamp)',
      outcome: 'Approved • Blocked Account Waived',
      summary: '22-year-old applicant with 12th-grade Baccalauria and Goethe B1 certificate matched to a Bavarian hospital training contract paying €1,380/mo.',
      verifiedChecklist: [
        '12th-Grade Diploma translated & apostilled',
        'Goethe-Zertifikat B1 verified',
        'Signed Ausbildungsvertrag (€1,380/mo gross ≥ €1,048 threshold)',
        'National D Visa stamped at regional German Mission (€75 fee)'
      ],
      milestones: [
        { day: 'Day 1', event: 'Profile & B1 certificate uploaded; automated §16a match (96%)' },
        { day: 'Day 4', event: 'German Lebenslauf formatted & sent to 6 Bavarian hospital groups' },
        { day: 'Day 26', event: 'Video interview passed; official Ausbildungsvertrag issued' },
        { day: 'Day 78', event: 'Embassy biometrics completed; §16a entry visa granted' }
      ]
    },
    {
      caseId: 'CASE-2026-DE-219',
      title: 'Female Software Developer Relocated Under Women in STEM',
      route: 'Kabul to Berlin, Germany',
      program: 'Women in STEM & EU Blue Card',
      duration: '7 Weeks (Pre-Screen to Arrival)',
      outcome: 'Approved • 21-Month PR Track',
      summary: 'Female Computer Science graduate started Stage 1 using Tazkira & digital transcripts while coordinating regional passport renewal and Berlin tech placement.',
      verifiedChecklist: [
        'Tazkira pre-screen followed by valid passport issuance',
        'University degree confirmed Anabin H+ equivalent',
        'Shortage-occupation contract €48,500/yr (exceeds 2026 €45,934.20 floor)',
        'Relocation & housing onboarding completed'
      ],
      milestones: [
        { day: 'Day 1', event: 'Preliminary intake accepted with digital degree scan' },
        { day: 'Day 9', event: 'Anabin H+ equivalence report compiled by specialist' },
        { day: 'Day 22', event: 'Technical interview & signed Berlin engineering offer' },
        { day: 'Day 49', event: 'EU Blue Card National Visa issued' }
      ]
    },
    {
      caseId: 'CASE-2026-UK-088',
      title: 'Clinical Nurse Fast-Tracked Under UK Health & Care Route',
      route: 'Islamabad to London, UK',
      program: 'UK Health & Care Worker Visa',
      duration: '24 Days (CoS to eVisa)',
      outcome: 'Approved • IHS Fee Exempt',
      summary: 'Registered nurse placed with an A-rated UK Home Office licensed healthcare sponsor at £32,073/yr, qualifying for £324 reduced fee and zero Health Surcharge.',
      verifiedChecklist: [
        'Sponsor verified A-rated on GOV.UK Register of Licensed Sponsors',
        'OET English B+ clinical score verified',
        'Certificate of Sponsorship (CoS) assigned under Band 5 pay scale',
        'UKVI digital eVisa granted in 24 calendar days'
      ],
      milestones: [
        { day: 'Day 1', event: 'Compliance audit & GOV.UK sponsor licence verification' },
        { day: 'Day 6', event: 'CoS issued & UKVI portal submission completed' },
        { day: 'Day 11', event: 'Biometrics & TB clearance uploaded' },
        { day: 'Day 24', event: 'UKVI approval notice & eVisa activated' }
      ]
    }
  ],
  testimonials: [
    {
      name: 'Maryam S.',
      route: 'Kabul to Berlin, Germany',
      program: 'Women in STEM & EU Blue Card',
      outcomeBadge: 'Approved in 7 Weeks',
      consentLabel: 'Written Consent & ID Verified (Demo)',
      salaryOrTerms: '€48,500/yr Software Role',
      avatarUrl: 'https://images.unsplash.com/photo-1758518729459-235dcaadc611?auto=format&fit=crop&w=400&q=80',
      quote:
        'I started Stage 1 using my Tazkira and digital bachelor transcripts. The specialist team verified my Anabin university match within 36 hours and guided me through my Berlin tech offer.',
      verifiedDate: 'Settled October 2026'
    },
    {
      name: 'Ahmad Z.',
      route: 'Herat to Munich, Germany',
      program: 'Germany Ausbildung (§16a Nursing)',
      outcomeBadge: 'Contract Signed • No Blocked Account',
      consentLabel: 'Post-Arrival Consent Verified (Demo)',
      salaryOrTerms: '€1,380/mo Training Allowance',
      avatarUrl: 'https://images.unsplash.com/photo-1705645930353-0e335311ef20?auto=format&fit=crop&w=400&q=80',
      quote:
        'GlobalPath formatted my German Lebenslauf and dispatched my Goethe B1 certificate directly to accredited hospital partners. Because my nursing contract exceeded €1,048/month, the embassy waived the blocked bank account.',
      verifiedDate: 'Settled September 2026'
    },
    {
      name: 'Nadia R.',
      route: 'Kabul to Toronto, Canada',
      program: 'Canada Skilled Mobility Track',
      outcomeBadge: 'PR Approved with Family',
      consentLabel: 'Written Consent & ID Verified (Demo)',
      salaryOrTerms: 'Fee Waiver + Settlement Support',
      avatarUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=400&q=80',
      quote:
        'The adapted credential assessment and humanitarian fee relief removed the financial barriers we faced. Having one clear dossier tracking number gave my family peace of mind throughout review.',
      verifiedDate: 'Settled August 2026'
    },
    {
      name: 'Dr. Tariq H.',
      route: 'Islamabad to London, UK',
      program: 'UK Health & Care Worker Visa',
      outcomeBadge: 'Approved in 24 Days',
      consentLabel: 'Video Testimonial Consent (Demo)',
      salaryOrTerms: 'IHS Exempt • NHS Band 6',
      avatarUrl: 'https://images.unsplash.com/photo-1769636929261-e913ed023c83?auto=format&fit=crop&w=400&q=80',
      quote:
        'Every UKVI compliance document was checked before our Certificate of Sponsorship filing. We saved thousands on the Health Surcharge exemption and received our decision in 24 days.',
      verifiedDate: 'Settled November 2026'
    }
  ],
  experts: [
    {
      name: 'Dr. Elena Rostova',
      role: 'Head of EU & Women’s STEM Mobility',
      credential: 'EU Mobility & §16a/Blue Card Compliance Lead (ID: DE-REG-4092)',
      languages: 'English, German, Dari/Persian',
      experience: '11 Years Experience',
      avatarUrl: 'https://images.unsplash.com/photo-1573497701291-18243a6dc63d?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Claire Tremblay',
      role: 'Canadian Immigration & EMPP Director',
      credential: 'RCIC Practice Slot (#R000000 — Demo Placeholder)',
      languages: 'English, French',
      experience: '9 Years Experience',
      avatarUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Tariq Mansoor',
      role: 'UK & Commonwealth Sponsor Specialist',
      credential: 'IAA / OISC Level 2 Practice Slot (UK-REG-0000 — Demo)',
      languages: 'English, Dari, Pashto, Urdu',
      experience: '8 Years Experience',
      avatarUrl: 'https://images.unsplash.com/photo-1769636929261-e913ed023c83?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Sarah Al-Hashimi',
      role: 'UAE Green Visa & GCC Relocation Lead',
      credential: 'MOHRE & ICP Corporate PRO Licensing (#AE-PRO-8812 — Demo)',
      languages: 'English, Arabic',
      experience: '10 Years Experience',
      avatarUrl: 'https://images.unsplash.com/photo-1573164574572-cb89e39749b4?auto=format&fit=crop&w=400&q=80'
    }
  ],
  companyIdentity: {
    legalName: 'GlobalPath Mobility & Relocation Services LLC (Template — Replace with Your Legal Entity)',
    registrationNo: 'Reg. No. GP-2026-884120 (Insert Official Trade License / EIN)',
    registeredOffice: 'Suite 410, International Mobility Center (Insert Physical Office Address)',
    complianceEmail: 'compliance@globalpath-example.com',
    dpoContact: 'privacy@globalpath-example.com (GDPR & Data Protection Officer)',
    regulatoryNotice: 'GlobalPath Mobility is a private visa preparation and employer-matching agency. We are not a government embassy. Official consular fees and final visa decisions rest solely with national immigration authorities.'
  },
  platformPreviews: [
    {
      id: 'prev-1',
      tabLabel: '1. Intake & Language Check',
      screenTitle: 'Step 2 — Automated Profile & Document Pre-Check (Redacted)',
      screenshotUrl: null, // Drop a real PNG path like '/screenshots/step2.png' here later
      badge: 'PII Masked',
      fields: [
        { k: 'Applicant Name', v: '[REDACTED — PII MASKED]', redacted: true },
        { k: 'Nationality & Gender', v: 'Afghanistan • Female (Priority Corridor)', redacted: false },
        { k: 'Qualification', v: 'Bachelor of Computer Science (2023)', redacted: false },
        { k: 'Document ID', v: 'Tazkira / Passport #[REDACTED]', redacted: true }
      ]
    },
    {
      id: 'prev-2',
      tabLabel: '2. 2026 Match Engine',
      screenTitle: 'Step 3 — Real-Time 2026 Threshold Scoring Matrix',
      screenshotUrl: null,
      badge: '96% Match Output',
      fields: [
        { k: 'Top Pathway', v: 'Women in STEM & EU Blue Card (96%)', redacted: false },
        { k: '2026 Salary Rule', v: '€45,934.20 Shortage Threshold Verified', redacted: false },
        { k: 'Second Pathway', v: 'Germany Ausbildung §16a (89%)', redacted: false },
        { k: 'Applicant Email', v: '[REDACTED]@gmail.com', redacted: true }
      ]
    },
    {
      id: 'prev-3',
      tabLabel: '3. Encrypted Upload',
      screenTitle: 'Step 4 — Document Integrity & IHK Employer Dispatch',
      screenshotUrl: null,
      badge: 'SHA-256 Verified',
      fields: [
        { k: 'Passport / ID Scan', v: 'Verified PDF (1.4 MB) — [FILE HASH MASKED]', redacted: true },
        { k: 'Degree Transcript', v: 'Verified PDF (2.1 MB) — Anabin Check Queued', redacted: false },
        { k: 'German CV (Lebenslauf)', v: 'Formatted for IHK / HWK HR Partners', redacted: false },
        { k: 'Dispatch Consent', v: 'Signed electronically [IP REDACTED]', redacted: true }
      ]
    },
    {
      id: 'prev-4',
      tabLabel: '4. Receipt & Tracking',
      screenTitle: 'Step 6 — Redacted Dossier Receipt & Live Review Status',
      screenshotUrl: null,
      badge: 'Status: Under Review',
      fields: [
        { k: 'Dossier Reference', v: 'GP-2026-[REDACTED]', redacted: true },
        { k: 'Payment Method', v: 'Visa •••• [4242] — Settled & Verified', redacted: false },
        { k: 'Assigned Officer', v: 'Dr. Elena Rostova (24–48 hr SLA)', redacted: false },
        { k: 'Email Dispatch', v: 'Official PDF Receipt Sent to [REDACTED]', redacted: true }
      ]
    }
  ],
  disclaimer: 'Preview mode: Replace placeholder license IDs, legal registration numbers, and sample cases with your verified business records prior to public launch.'
};

const PROMO_CODES = {
  WOMEN50: { type: 'percent', value: 50, label: 'Women’s Mobility Relief (50% Off)' },
  AFGHAN50: { type: 'percent', value: 50, label: 'Priority Corridor Assistance (50% Off)' },
  RELIEF100: { type: 'percent', value: 100, label: 'Full Humanitarian Agency Fee Waiver (100%)' }
};

// In-memory stores (replace with PostgreSQL / MongoDB in production)
const PAYMENT_INTENTS_DB = new Map();
const APPLICATIONS_DB = new Map();

const EDUCATION_RANK = {
  highschool: 1,
  diploma: 2,
  bachelor: 3,
  master: 4,
  phd: 5
};

const CASE_OFFICERS = [
  'Dr. Elena Rostova (Senior EU & Women’s Mobility Advisor)',
  'Tariq Mansoor (UK & Commonwealth Immigration Specialist)',
  'Sarah Al-Hashimi (UAE & Gulf Residency Director)',
  'Claire Tremblay (Canadian Economic & EMPP Lead)'
];

// ============================================================================
// MATCHING ENGINE
// ============================================================================
function evaluateMatches(profile) {
  const userEduRank = EDUCATION_RANK[profile.education] || 1;
  const userLangs = Array.isArray(profile.languages) ? profile.languages : [];
  const expYears = Number(profile.experienceYears) || 0;
  const isWoman = profile.gender === 'female';
  const nationality = (profile.nationality || '').trim();
  const goal = profile.goal || 'work';
  const hasJobOffer = profile.hasJobOffer === 'yes';
  const field = (profile.fieldOfStudy || '').toLowerCase();

  const scored = VISAS_CATALOG.map((visa) => {
    let score = 48;
    const reasons = [];

    if (visa.womenFocused) {
      if (isWoman) {
        score += 22;
        reasons.push('Dedicated priority corridor for women');
      } else {
        score -= 50;
      }
    }

    if (
      nationality &&
      visa.priorityNationalities.some((n) => n.toLowerCase() === nationality.toLowerCase())
    ) {
      score += 14;
      reasons.push(`Adapted documentation pathway for ${nationality}`);
    }

    const reqEduRank = EDUCATION_RANK[visa.minEducation] || 1;
    if (userEduRank >= reqEduRank) {
      score += userEduRank > reqEduRank ? 15 : 12;
      reasons.push('Satisfies minimum academic qualification');
    } else {
      score -= 16;
    }

    const matchedLangs = visa.preferredLanguages.filter((l) =>
      userLangs.some((ul) => ul.toLowerCase() === l.toLowerCase())
    );
    if (matchedLangs.length > 0) {
      score += Math.min(14, 8 + matchedLangs.length * 3);
      reasons.push(`Language alignment: ${matchedLangs.join(', ')}`);
    } else if (userLangs.includes('Dari/Persian') || userLangs.includes('Pashto')) {
      if (visa.womenFocused) {
        score += 6;
        reasons.push('Includes pre-arrival bridge language support');
      }
    }

    if (expYears >= 2 && visa.category === 'Work Visa') {
      score += Math.min(12, 6 + expYears);
      reasons.push(`${expYears} yrs work experience supports skilled classification`);
    } else if (expYears >= 1) {
      score += 5;
    }

    const isStemOrHealth =
      /software|it|tech|engineer|computer|data|nurse|doctor|medic|health|midwife|bio|teach/.test(field);
    if (
      isStemOrHealth &&
      (visa.id === 'women-stem-germany' ||
        visa.id === 'eu-blue-card-2026' ||
        visa.id === 'uk-skilled-healthcare')
    ) {
      score += 7;
      reasons.push('High-demand STEM / Healthcare shortage profession');
    }

    if (hasJobOffer && visa.category === 'Work Visa') {
      score += 9;
      reasons.push('Existing job offer accelerates permit issuance');
    } else if (
      !hasJobOffer &&
      (visa.id === 'women-stem-germany' ||
        visa.id === 'canada-empp-women' ||
        visa.id === 'women-academic-corridor')
    ) {
      score += 6;
      reasons.push('Eligible without a prior job offer');
    }

    if (goal === 'women_safety_work' && visa.womenFocused) {
      score += 8;
    } else if (goal === 'work' && visa.category === 'Work Visa') {
      score += 6;
    } else if (goal === 'study_work' && visa.id === 'women-academic-corridor') {
      score += 12;
      reasons.push('Matches academic scholarship + part-time work goal');
    } else if (goal === 'ausbildung' && visa.id === 'germany-ausbildung-2026') {
      score += 18;
      reasons.push('Matches your Germany Ausbildung vocational training goal');
    }

// Age, Language & No-Job-Offer intelligence for new 2026 Germany & global pathways
    const applicantAge = Number(profile.age) || 25;
    if (visa.id === 'germany-ausbildung-2026' || visa.id === 'germany-ausbildung-search-17') {
      if (applicantAge >= 18 && applicantAge <= 35) {
        score += 8;
        reasons.push(visa.id === 'germany-ausbildung-search-17'
          ? 'Meets mandatory under-35 age rule for §17 search visa'
          : 'Ideal age bracket (18–35) for §16a vocational training');
      } else if (visa.id === 'germany-ausbildung-search-17' && applicantAge >= 35) {
        score -= 25;
      }

      if (profile.ausbildungGermanLevel === 'B1' || profile.ausbildungGermanLevel === 'B2') {
        score += 10;
        reasons.push(`Meets German ${profile.ausbildungGermanLevel} embassy requirement`);
      }
      if (goal === 'ausbildung') {
        score += 12;
      }
      if (visa.id === 'germany-ausbildung-2026' && profile.ausbildungTrade) {
        reasons.push(`Target trade: ${profile.ausbildungTrade}`);
      }
    }

    if (visa.id === 'germany-recognition-16d') {
      if (userEduRank >= 2 && (userLangs.includes('German') || profile.ausbildungGermanLevel === 'A2' || profile.ausbildungGermanLevel === 'B1')) {
        score += 11;
        reasons.push('Qualifies for §16d German A2 work-first recognition route');
      }
    }

    if (visa.id === 'germany-chancenkarte-20a' && !hasJobOffer && userEduRank >= 2) {
      score += 12;
      reasons.push('No upfront job offer required (12-mo §20a Opportunity Card)');
    }

    if ((visa.id === 'ireland-critical-skills-2026' || visa.id === 'nz-aewv-2026') && userLangs.includes('English')) {
      score += 6;
      reasons.push('English-language workplace alignment');
    }

    if (visa.id === 'austria-rwr-card-2026' && (userLangs.includes('German') || applicantAge < 35)) {
      score += 7;
      reasons.push('Strong Red-White-Red points profile (age/language)');
    }

    const finalScore = Math.max(32, Math.min(98, score));

    return {
      ...visa,
      matchScore: finalScore,
      matchLabel:
        finalScore >= 85
          ? 'Optimal Match'
          : finalScore >= 72
          ? 'Strong Eligibility'
          : 'Viable Option',
      reasons: reasons.length > 0 ? reasons : ['Meets baseline international mobility criteria']
    };
  });

  return scored
    .filter((v) => !(v.womenFocused && !isWoman))
    .sort((a, b) => b.matchScore - a.matchScore);
}

// ============================================================================
// API ROUTES
// ============================================================================

app.get('/api/portal-data', (req, res) => {
  res.json({
    success: true,
    paymentMode: PAYMENT_MODE,
    visas: VISAS_CATALOG,
    updates: PORTAL_UPDATES,
    faqs: PORTAL_FAQS,
    socialProof: SOCIAL_PROOF
  });
});

app.get('/api/visas', (req, res) => {
  res.json({ success: true, visas: VISAS_CATALOG });
});

app.post('/api/match', (req, res) => {
  const profile = req.body;
  if (!profile || !profile.firstName || !profile.lastName || !profile.nationality) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your first name, last name, and nationality.'
    });
  }

  setTimeout(() => {
    const matches = evaluateMatches(profile);
    res.json({ success: true, profile, matches });
  }, 550);
});

// ============================================================================
// PAYMENT INTENT & CARD CHECKOUT ENDPOINTS
// (Structured like Stripe PaymentIntents for seamless live upgrade)
// ============================================================================

// ============================================================================
// PAYMENT DEADLINE & AUTO-REJECTION QUEUE ENFORCER
// ============================================================================
function enforcePaymentDeadlines(targetRecord = null) {
  const now = Date.now();
  const records = targetRecord ? [targetRecord] : Array.from(APPLICATIONS_DB.values());

  records.forEach((appRecord) => {
    if (
      appRecord &&
      appRecord.decision === 'approved' &&
      appRecord.paymentStatus !== 'paid' &&
      appRecord.paymentDeadline
    ) {
      const deadlineMs = Date.parse(appRecord.paymentDeadline);
      if (!Number.isNaN(deadlineMs) && now > deadlineMs) {
        appRecord.decision = 'rejected';
        appRecord.status = 'Auto-Closed: Payment Deadline Expired';
        appRecord.paymentStatus = 'expired';
        appRecord.decisionAt = new Date().toISOString();
        appRecord.stage = 2;
        appRecord.decisionDetails = {
          code: `EXP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          reviewedBy: 'Automated Queue Compliance System',
          notes:
            'Your preliminary approval expired because the processing fee was not settled within the allocated payment window. To keep review queues fair, this slot has been released to the next applicant. You may submit a fresh application if spots reopen.',
          refusalReasons: [
            'Approved processing fee was not paid before the mandatory deadline timer expired',
            'Application slot automatically closed and reassigned to the next queued applicant'
          ],
          canReapply: true
        };
        if (appRecord.employerDistribution) {
          appRecord.employerDistribution.dispatchStatus = 'Cancelled — Payment Window Expired';
        }
        appRecord.documents = appRecord.documents.map((d) => ({
          ...d,
          status: 'Closed — Payment Timeout'
        }));
        appRecord.timeline = [
          appRecord.timeline[0],
          appRecord.timeline[1],
          {
            title: 'Payment Window Expired — Case Automatically Closed',
            description: 'No payment was received before the deadline. The case has been closed and queue advanced to the next applicant.',
            completed: true,
            active: false,
            timestamp: new Date().toLocaleString()
          }
        ];
        APPLICATIONS_DB.set(appRecord.trackingId, appRecord);
      }
    }
  });
}

// Sweep pending approved payments every 5 seconds
setInterval(() => enforcePaymentDeadlines(), 5000);
// ============================================================================
// POST-APPROVAL PAYMENT ENDPOINTS
// (Only unlocked AFTER Staff Admin approves the free review dossier)
// ============================================================================

app.post('/api/payments/create-intent', (req, res) => {
  const { trackingId, promoCode } = req.body || {};
  const cleanId = (trackingId || '').trim().toUpperCase();
  const appRecord = APPLICATIONS_DB.get(cleanId);

if (!appRecord) {
    return res.status(404).json({ success: false, message: 'Application dossier not found.' });
  }

  enforcePaymentDeadlines(appRecord);

  if (appRecord.paymentStatus === 'expired') {
    return res.status(410).json({
      success: false,
      message: 'Your payment timer has expired. This case has been auto-closed and the queue moved to the next applicant.'
    });
  }

  if (appRecord.decision !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Payment is only available after our review team approves your eligibility and documents.'
    });
  }

  const visa = VISAS_CATALOG.find((v) => v.id === appRecord.visaId);
  if (!visa) {
    return res.status(404).json({ success: false, message: 'Selected visa program not found.' });
  }

  const baseFee = Number(visa.agencyFee) || 95;
  const verificationFee = 15;
  const subtotal = baseFee + verificationFee;

  let discount = 0;
  let appliedPromo = null;
  const cleanCode = (promoCode || '').trim().toUpperCase();

  if (cleanCode) {
    const promo = PROMO_CODES[cleanCode];
    if (!promo) {
      return res.status(400).json({
        success: false,
        message: `Promo code "${cleanCode}" is invalid or expired. Try WOMEN50 or RELIEF100.`
      });
    }
    discount = Math.round((subtotal * promo.value) / 100);
    appliedPromo = { code: cleanCode, label: promo.label, percent: promo.value };
  }

  const total = Math.max(0, subtotal - discount);
  const paymentIntentId = `pi_${crypto.randomBytes(8).toString('hex')}`;

  const intentRecord = {
    paymentIntentId,
    trackingId: appRecord.trackingId,
    visaId: visa.id,
    visaTitle: visa.title,
    currency: 'USD',
    lineItems: [
      { label: `${visa.category} Official Filing & Sponsorship Progression`, amount: baseFee },
      { label: 'Consular Compliance & Translation Formatting', amount: verificationFee }
    ],
    subtotal,
    discount,
    appliedPromo,
    total,
    status: total === 0 ? 'waived_ready' : 'requires_payment_method',
    paymentMode: PAYMENT_MODE,
    createdAt: new Date().toISOString()
  };

  PAYMENT_INTENTS_DB.set(paymentIntentId, intentRecord);
  res.json({ success: true, intent: intentRecord });
});

app.post('/api/payments/confirm', (req, res) => {
  const { paymentIntentId, cardBrand, last4, cardholderName, billingCountry } = req.body || {};
  const intent = PAYMENT_INTENTS_DB.get(paymentIntentId);

  if (!intent) {
    return res.status(404).json({
      success: false,
      message: 'Payment session expired or not found. Please try again.'
    });
  }

  const appRecord = APPLICATIONS_DB.get(intent.trackingId);
  enforcePaymentDeadlines(appRecord);
  if (!appRecord || appRecord.decision !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'This dossier is not approved for payment progression.'
    });
  }

  const finalizePayment = (receipt) => {
    intent.status = 'succeeded';
    intent.receipt = receipt;

    appRecord.paymentStatus = 'paid';
    appRecord.paymentReceipt = receipt;
    appRecord.status = 'Fee Paid — Active Progression';
    appRecord.stage = 3;

    // Update timeline to reflect settled fee and progression
    appRecord.timeline = [
      appRecord.timeline[0],
      {
        ...appRecord.timeline[1],
        completed: true,
        active: false,
        timestamp: appRecord.decisionAt ? new Date(appRecord.decisionAt).toLocaleString() : 'Approved'
      },
      {
        title: 'Processing Fee Settled & Progression Activated',
        description: `${receipt.method === 'Fee Waiver' ? 'Humanitarian Fee Waiver applied' : `${receipt.cardBrand} •••• ${receipt.last4} ($${receipt.amountPaid} USD) settled`}. Official filing package for ${appRecord.visaCountry} is now in progress.`,
        completed: true,
        active: false,
        timestamp: new Date().toLocaleString()
      },
      {
        title: 'Employer / Sponsor & Consular Filing',
        description: `Active preparation of official ${appRecord.visaCountry} submission packet and appointment coordination.`,
        completed: false,
        active: true,
        timestamp: 'In Progress'
      },
      {
        title: 'Final Visa Decision & Relocation Briefing',
        description: 'Approval notification, travel coordination, and arrival settlement checklist.',
        completed: false,
        active: false,
        timestamp: 'Pending Consular Review'
      }
    ];

    APPLICATIONS_DB.set(appRecord.trackingId, appRecord);
    return res.json({ success: true, intent, application: appRecord });
  };

  if (intent.total === 0) {
    return finalizePayment({
      transactionId: `WAIV-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      method: 'Fee Waiver',
      cardBrand: 'Waiver',
      last4: '0000',
      cardholderName: cardholderName || appRecord.applicantName,
      billingCountry: billingCountry || 'International',
      amountPaid: 0,
      currency: intent.currency,
      paidAt: new Date().toISOString(),
      status: 'Fee Waived ($0.00)'
    });
  }

  if (!last4 || !/^\d{4}$/.test(last4) || !cardholderName) {
    return res.status(400).json({
      success: false,
      message: 'Valid cardholder name and tokenized card verification are required.'
    });
  }

  setTimeout(() => {
    finalizePayment({
      transactionId: `TXN-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      method: 'Card',
      cardBrand: cardBrand || 'Visa',
      last4,
      cardholderName: cardholderName.trim(),
      billingCountry: billingCountry || 'International',
      amountPaid: intent.total,
      currency: intent.currency,
      paidAt: new Date().toISOString(),
      status: 'Paid & Settled (Sandbox)'
    });
  }, 600);
});

// ============================================================================
// APPLICATION SUBMISSION & TRACKING
// ============================================================================
app.post('/api/applications', (req, res) => {
  try {
    const { profile, visaId, documents, ausbildungDispatch } = req.body;

    if (!profile || !visaId || !Array.isArray(documents) || documents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Incomplete submission. Please select a visa and upload all required documents.'
      });
    }

    const visa = VISAS_CATALOG.find((v) => v.id === visaId);
    if (!visa) {
      return res.status(404).json({ success: false, message: 'Selected visa program not found.' });
    }

    const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const trackingId = `GP-${new Date().getFullYear()}-${randomCode}`;

    const appUploadDir = path.join(UPLOADS_DIR, trackingId);
    fs.mkdirSync(appUploadDir, { recursive: true });

    const savedDocuments = documents.map((doc) => {
      const safeBaseName = path
        .basename(doc.fileName || 'document.pdf')
        .replace(/[^a-zA-Z0-9._-]/g, '_');
      const storedFileName = `${doc.docTypeId}_${safeBaseName}`;
      const filePath = path.join(appUploadDir, storedFileName);

      if (doc.fileData && typeof doc.fileData === 'string') {
        const base64Content = doc.fileData.includes(',')
          ? doc.fileData.split(',')[1]
          : doc.fileData;
        fs.writeFileSync(filePath, Buffer.from(base64Content, 'base64'));
      }

return {
        docTypeId: doc.docTypeId,
        label: doc.label,
        fileName: doc.fileName,
        storedFileName,
        fileSize: doc.fileSize,
        status: 'Uploaded • Pending Officer Review',
        uploadedAt: new Date().toISOString()
      };
    });

    const assignedOfficer = CASE_OFFICERS[Math.floor(Math.random() * CASE_OFFICERS.length)];

    const applicationRecord = {
      trackingId,
      applicantName: `${profile.firstName} ${profile.lastName}`,
      email: profile.email,
      nationality: profile.nationality,
      profession: profile.fieldOfStudy,
      education: profile.education,
      languages: profile.languages || [],
      visaId: visa.id,
      visaTitle: visa.title,
      visaCountry: visa.country,
      agencyFee: visa.agencyFee,
      assignedOfficer,
      status: 'Under Free Specialist Review',
      decision: 'pending', // 'pending' | 'approved' | 'rejected'
      decisionAt: null,
      decisionDetails: null,
      paymentStatus: 'not_due_yet', // 'not_due_yet' | 'awaiting_payment' | 'paid'
      paymentReceipt: null,
      stage: 2,
      submittedAt: new Date().toISOString(),
      estimatedReviewTime: '24–48 Business Hours (Free)',
      employerDistribution: (visa.id === 'germany-ausbildung-2026' && ausbildungDispatch) ? {
        trade: ausbildungDispatch.trade,
        germanLevel: ausbildungDispatch.germanLevel,
        preferredState: ausbildungDispatch.preferredState,
        portalsSynced: ['Make it in Germany', 'Bundesagentur für Arbeit', 'IHK Lehrstellenbörse', 'Ausbildung.de'],
        employerTargets: visa.partnerEmployers,
        consentAuthorized: true,
        dispatchStatus: 'Queued Pending Free Specialist Approval'
      } : null,
      documents: savedDocuments,
      timeline: [
        {
          title: 'Free Assessment Dossier Received',
          description: `${savedDocuments.length} document(s) encrypted and submitted with $0.00 upfront fee.`,
          completed: true,
          timestamp: new Date().toLocaleString()
        },
        {
          title: 'Specialist Eligibility & Document Review',
          description: `Assigned to ${assignedOfficer}. We verify your documents free of charge before any processing fee is requested.`,
          completed: false,
          active: true,
          timestamp: 'In Progress (24–48 hrs)'
        },
        {
          title: 'Decision & Next-Step Payment Gate',
          description: 'If approved, you unlock fee payment to begin official employer/consular filing. If refused, full embassy-style reasons are provided.',
          completed: false,
          active: false,
          timestamp: 'Pending Review'
        },
        {
          title: 'Official Consular / Employer Progression',
          description: `Preparation of official ${visa.country} submission packet and appointment coordination.`,
          completed: false,
          active: false,
          timestamp: 'Pending Approval & Fee'
        }
      ]
    };

    APPLICATIONS_DB.set(trackingId, applicationRecord);

    setTimeout(() => {
      res.status(201).json({
        success: true,
        application: applicationRecord
      });
    }, 550);
  } catch (err) {
    console.error('Application submission error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to submit dossier. Please try again.'
    });
  }
});

// ============================================================================
// STAFF ADMIN PANEL API ROUTES
// ============================================================================
function requireAdmin(req, res, next) {
  const pass = req.headers['x-admin-passcode'];
  if (pass !== ADMIN_PASSCODE) {
    return res.status(401).json({ success: false, message: 'Invalid staff access passcode.' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { passcode } = req.body || {};
  if (passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ success: false, message: 'Incorrect staff passcode.' });
  }
  res.json({ success: true, message: 'Staff session authorized.' });
});

app.get('/api/admin/applications', requireAdmin, (req, res) => {
  enforcePaymentDeadlines();
  const list = Array.from(APPLICATIONS_DB.values()).sort(
    (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
  );
  const stats = {
    total: list.length,
    pending: list.filter((a) => a.decision === 'pending').length,
    approvedAwaitingPay: list.filter((a) => a.decision === 'approved' && a.paymentStatus !== 'paid').length,
    rejected: list.filter((a) => a.decision === 'rejected').length,
    paidActive: list.filter((a) => a.paymentStatus === 'paid').length
  };
  res.json({ success: true, applications: list, stats });
});

app.post('/api/admin/applications/:trackingId/decision', requireAdmin, (req, res) => {
  const id = (req.params.trackingId || '').trim().toUpperCase();
  const appRecord = APPLICATIONS_DB.get(id);

  if (!appRecord) {
    return res.status(404).json({ success: false, message: 'Application dossier not found.' });
  }

  const { decision, officerNotes, refusalReasons, canReapply, reviewerName, paymentWindowMinutes } = req.body || {};
  if (decision !== 'approved' && decision !== 'rejected') {
    return res.status(400).json({ success: false, message: 'Decision must be "approved" or "rejected".' });
  }

  const reviewedBy = (reviewerName || appRecord.assignedOfficer).trim();
  appRecord.decision = decision;
  appRecord.decisionAt = new Date().toISOString();

if (decision === 'approved') {
    const windowMinutes = Math.max(1, Number(paymentWindowMinutes) || 2880); // Default 48 hours (2880 mins)
    const deadlineIso = new Date(Date.now() + windowMinutes * 60 * 1000).toISOString();
    appRecord.status = 'Approved — Awaiting Processing Fee';
    appRecord.paymentStatus = 'awaiting_payment';
    appRecord.paymentDeadline = deadlineIso;
    appRecord.paymentWindowMinutes = windowMinutes;
    appRecord.stage = 3;
    appRecord.decisionDetails = {
      code: `APR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      reviewedBy,
      notes: officerNotes || 'All uploaded documents and eligibility criteria have been verified and approved by our review team. Please settle your processing fee to advance your application to official filing.',
      refusalReasons: [],
      canReapply: true
    };
    appRecord.documents = appRecord.documents.map((d) => ({
      ...d,
      status: 'Approved by Review Specialist'
    }));
    if (appRecord.employerDistribution) {
      appRecord.employerDistribution.dispatchStatus = 'Approved — Ready for Dispatch Upon Fee Settlement';
    }
    appRecord.timeline = [
      appRecord.timeline[0],
      {
        title: 'Specialist Review Completed — Approved',
        description: `Approved by ${reviewedBy}. ${appRecord.decisionDetails.notes}`,
        completed: true,
        active: false,
        timestamp: new Date().toLocaleString()
      },
{
        title: 'Next Step: Pay Before Deadline Timer Expires',
        description: `To progress your approved dossier to official ${appRecord.visaCountry} filing, complete fee payment before ${new Date(deadlineIso).toLocaleString()} or the case will automatically close.`,
        completed: false,
        active: true,
        timestamp: `Due by ${new Date(deadlineIso).toLocaleString()}`
      },
      {
        title: 'Official Consular / Employer Progression',
        description: `Formal submission and appointment coordination for ${appRecord.visaCountry}.`,
        completed: false,
        active: false,
        timestamp: 'Awaiting Fee Payment'
      }
    ];
  } else {
    const reasonsList = Array.isArray(refusalReasons) && refusalReasons.length > 0
      ? refusalReasons
      : ['Submitted documentation did not meet minimum program requirements'];

    appRecord.status = 'Decision: Refused';
    appRecord.paymentStatus = 'not_required';
    appRecord.stage = 2;
    appRecord.decisionDetails = {
      code: `REF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      reviewedBy,
      notes: officerNotes || 'After careful evaluation of your submitted dossier, our review team is unable to approve this application for progression at this time. Please review the documented refusal grounds above before re-applying.',
      refusalReasons: reasonsList,
      canReapply: canReapply !== false
    };
    appRecord.documents = appRecord.documents.map((d) => ({
      ...d,
      status: 'Reviewed — Refusal Notice Issued'
    }));
    appRecord.timeline = [
      appRecord.timeline[0],
      {
        title: 'Specialist Review Completed — Refusal Notice Issued',
        description: `Decision Ref ${appRecord.decisionDetails.code} issued by ${reviewedBy}. No processing fee was charged.`,
        completed: true,
        active: false,
        timestamp: new Date().toLocaleString()
      }
    ];
  }

  APPLICATIONS_DB.set(id, appRecord);
  res.json({ success: true, application: appRecord });
});

app.post('/api/applications/my-cases', (req, res) => {
  enforcePaymentDeadlines();
  const { trackingIds, email } = req.body || {};
  const idSet = new Set(
    Array.isArray(trackingIds) ? trackingIds.map((id) => String(id).trim().toUpperCase()) : []
  );
  const cleanEmail = (email || '').trim().toLowerCase();

  const matched = Array.from(APPLICATIONS_DB.values())
    .filter((app) => {
      const byId = idSet.has(app.trackingId);
      const byEmail = cleanEmail && (app.email || '').toLowerCase() === cleanEmail;
      return byId || byEmail;
    })
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

  res.json({ success: true, applications: matched });
});

app.get('/api/applications/:trackingId', (req, res) => {
  const id = (req.params.trackingId || '').trim().toUpperCase();
  const record = APPLICATIONS_DB.get(id);
  enforcePaymentDeadlines(record);
  if (!record) {
    return res.status(404).json({
      success: false,
      message: `No dossier found matching Tracking ID "${id}". Please double-check your reference code.`
    });
  }

  res.json({ success: true, application: record });
});

// Private Staff Dashboard URL (never linked on public pages)
app.get('/staff', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'staff.html'));
});

// Secure Staff Document Download Endpoint
app.get('/api/admin/applications/:trackingId/files/:docTypeId', requireAdmin, (req, res) => {
  const id = (req.params.trackingId || '').trim().toUpperCase();
  const docTypeId = req.params.docTypeId;
  const appRecord = APPLICATIONS_DB.get(id);
  if (!appRecord) return res.status(404).json({ success: false, message: 'Dossier not found.' });

  const doc = appRecord.documents.find((d) => d.docTypeId === docTypeId);
  if (!doc || !doc.storedFileName) {
    return res.status(404).json({ success: false, message: 'Document record not found.' });
  }

  const filePath = path.join(UPLOADS_DIR, id, path.basename(doc.storedFileName));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'File missing on server.' });
  }

  res.download(filePath, doc.fileName);
});

app.listen(PORT, () => {
  console.log(`GlobalPath Visas & Mobility Portal running on http://localhost:${PORT} (Payment Mode: ${PAYMENT_MODE})`);
});
