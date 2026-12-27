/**
 * Comprehensive Subject Catalog (130+ subjects across 7 streams)
 * Students can search/pick any subject here OR simply type a custom subject name.
 */
window.SUBJECT_CATALOG = [
  // Core & School
  { name: "Mathematics", category: "Core & School", defaultMax: 100 },
  { name: "English", category: "Core & School", defaultMax: 100 },
  { name: "English Literature", category: "Core & School", defaultMax: 100 },
  { name: "Physics", category: "Core & School", defaultMax: 100 },
  { name: "Chemistry", category: "Core & School", defaultMax: 100 },
  { name: "Biology", category: "Core & School", defaultMax: 100 },
  { name: "Computer Science", category: "Core & School", defaultMax: 100 },
  { name: "General Science", category: "Core & School", defaultMax: 100 },
  { name: "Social Studies", category: "Core & School", defaultMax: 100 },
  { name: "History", category: "Core & School", defaultMax: 100 },
  { name: "Geography", category: "Core & School", defaultMax: 100 },
  { name: "Civics & Political Science", category: "Core & School", defaultMax: 100 },
  { name: "Hindi", category: "Core & School", defaultMax: 100 },
  { name: "Malayalam", category: "Core & School", defaultMax: 100 },
  { name: "Tamil", category: "Core & School", defaultMax: 100 },
  { name: "Kannada", category: "Core & School", defaultMax: 100 },
  { name: "Telugu", category: "Core & School", defaultMax: 100 },
  { name: "Sanskrit", category: "Core & School", defaultMax: 100 },
  { name: "French", category: "Core & School", defaultMax: 100 },
  { name: "German", category: "Core & School", defaultMax: 100 },
  { name: "Spanish", category: "Core & School", defaultMax: 100 },
  { name: "Environmental Science", category: "Core & School", defaultMax: 100 },
  { name: "Physical Education", category: "Core & School", defaultMax: 100 },
  { name: "Information Practices", category: "Core & School", defaultMax: 100 },
  { name: "General Knowledge", category: "Core & School", defaultMax: 50 },

  // Computer Science & IT
  { name: "Data Structures & Algorithms", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Database Management Systems (DBMS)", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Operating Systems", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Computer Networks", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Software Engineering", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Object-Oriented Programming (OOP)", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Python Programming", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Java Programming", category: "Computer Science & IT", defaultMax: 100 },
  { name: "C Programming", category: "Computer Science & IT", defaultMax: 100 },
  { name: "C++ Programming", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Web Development", category: "Computer Science & IT", defaultMax: 100 },
  { name: "JavaScript & Frontend", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Artificial Intelligence", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Machine Learning", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Deep Learning", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Natural Language Processing", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Computer Vision", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Data Science & Analytics", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Big Data Analytics", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Cyber Security", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Cryptography & Network Security", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Cloud Computing", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Distributed Systems", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Compiler Design", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Theory of Computation", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Computer Organization & Architecture", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Discrete Mathematics", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Mobile App Development", category: "Computer Science & IT", defaultMax: 100 },
  { name: "UI/UX Design", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Blockchain Technology", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Internet of Things (IoT)", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Computer Graphics", category: "Computer Science & IT", defaultMax: 100 },
  { name: "DevOps & CI/CD", category: "Computer Science & IT", defaultMax: 100 },
  { name: "SQL & Relational Databases", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Data Mining & Warehousing", category: "Computer Science & IT", defaultMax: 100 },
  { name: "Software Testing & QA", category: "Computer Science & IT", defaultMax: 100 },

  // Engineering & Electronics
  { name: "Engineering Mathematics I", category: "Engineering", defaultMax: 100 },
  { name: "Engineering Mathematics II", category: "Engineering", defaultMax: 100 },
  { name: "Engineering Physics", category: "Engineering", defaultMax: 100 },
  { name: "Engineering Chemistry", category: "Engineering", defaultMax: 100 },
  { name: "Engineering Graphics & CAD", category: "Engineering", defaultMax: 100 },
  { name: "Basic Electrical Engineering", category: "Engineering", defaultMax: 100 },
  { name: "Basic Electronics Engineering", category: "Engineering", defaultMax: 100 },
  { name: "Digital Logic Design", category: "Engineering", defaultMax: 100 },
  { name: "Analog Circuits", category: "Engineering", defaultMax: 100 },
  { name: "Signals & Systems", category: "Engineering", defaultMax: 100 },
  { name: "Microprocessors & Microcontrollers", category: "Engineering", defaultMax: 100 },
  { name: "Embedded Systems", category: "Engineering", defaultMax: 100 },
  { name: "VLSI Design", category: "Engineering", defaultMax: 100 },
  { name: "Control Systems", category: "Engineering", defaultMax: 100 },
  { name: "Power Electronics", category: "Engineering", defaultMax: 100 },
  { name: "Communication Systems", category: "Engineering", defaultMax: 100 },
  { name: "Thermodynamics", category: "Engineering", defaultMax: 100 },
  { name: "Fluid Mechanics", category: "Engineering", defaultMax: 100 },
  { name: "Strength of Materials", category: "Engineering", defaultMax: 100 },
  { name: "Engineering Mechanics", category: "Engineering", defaultMax: 100 },
  { name: "Structural Analysis", category: "Engineering", defaultMax: 100 },
  { name: "Robotics & Automation", category: "Engineering", defaultMax: 100 },
  { name: "Circuit Analysis", category: "Engineering", defaultMax: 100 },

  // Pure Sciences & Math
  { name: "Calculus", category: "Science & Math", defaultMax: 100 },
  { name: "Linear Algebra", category: "Science & Math", defaultMax: 100 },
  { name: "Probability & Statistics", category: "Science & Math", defaultMax: 100 },
  { name: "Differential Equations", category: "Science & Math", defaultMax: 100 },
  { name: "Organic Chemistry", category: "Science & Math", defaultMax: 100 },
  { name: "Inorganic Chemistry", category: "Science & Math", defaultMax: 100 },
  { name: "Physical Chemistry", category: "Science & Math", defaultMax: 100 },
  { name: "Quantum Mechanics", category: "Science & Math", defaultMax: 100 },
  { name: "Electromagnetism", category: "Science & Math", defaultMax: 100 },
  { name: "Optics & Photonics", category: "Science & Math", defaultMax: 100 },
  { name: "Biochemistry", category: "Science & Math", defaultMax: 100 },
  { name: "Microbiology", category: "Science & Math", defaultMax: 100 },
  { name: "Genetics", category: "Science & Math", defaultMax: 100 },
  { name: "Biotechnology", category: "Science & Math", defaultMax: 100 },
  { name: "Botany", category: "Science & Math", defaultMax: 100 },
  { name: "Zoology", category: "Science & Math", defaultMax: 100 },
  { name: "Geology", category: "Science & Math", defaultMax: 100 },
  { name: "Astronomy & Astrophysics", category: "Science & Math", defaultMax: 100 },
  { name: "Numerical Methods", category: "Science & Math", defaultMax: 100 },

  // Commerce & Management
  { name: "Accountancy", category: "Commerce & Business", defaultMax: 100 },
  { name: "Financial Accounting", category: "Commerce & Business", defaultMax: 100 },
  { name: "Cost Accounting", category: "Commerce & Business", defaultMax: 100 },
  { name: "Corporate Accounting", category: "Commerce & Business", defaultMax: 100 },
  { name: "Business Studies", category: "Commerce & Business", defaultMax: 100 },
  { name: "Economics", category: "Commerce & Business", defaultMax: 100 },
  { name: "Microeconomics", category: "Commerce & Business", defaultMax: 100 },
  { name: "Macroeconomics", category: "Commerce & Business", defaultMax: 100 },
  { name: "Business Law", category: "Commerce & Business", defaultMax: 100 },
  { name: "Taxation & GST", category: "Commerce & Business", defaultMax: 100 },
  { name: "Auditing", category: "Commerce & Business", defaultMax: 100 },
  { name: "Marketing Management", category: "Commerce & Business", defaultMax: 100 },
  { name: "Human Resource Management", category: "Commerce & Business", defaultMax: 100 },
  { name: "Financial Management", category: "Commerce & Business", defaultMax: 100 },
  { name: "Entrepreneurship", category: "Commerce & Business", defaultMax: 100 },
  { name: "Operations Management", category: "Commerce & Business", defaultMax: 100 },
  { name: "Business Ethics", category: "Commerce & Business", defaultMax: 100 },
  { name: "Banking & Insurance", category: "Commerce & Business", defaultMax: 100 },

  // Arts, Law & Humanities
  { name: "Psychology", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Sociology", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Philosophy", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Political Science", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Public Administration", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Journalism & Mass Communication", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Fine Arts", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Constitutional Law", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Education & Pedagogy", category: "Arts & Humanities", defaultMax: 100 },
  { name: "World History", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Linguistics", category: "Arts & Humanities", defaultMax: 100 },
  { name: "Music Theory", category: "Arts & Humanities", defaultMax: 100 },

  // Labs, Projects & General
  { name: "Programming Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "DBMS Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Data Structures Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Physics Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Chemistry Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Biology Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Electronics Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Networking Lab", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Mini Project", category: "Labs & Practicals", defaultMax: 100 },
  { name: "Final Year Project", category: "Labs & Practicals", defaultMax: 200 },
  { name: "Seminar & Presentation", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Communication Skills", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Aptitude & Reasoning", category: "Labs & Practicals", defaultMax: 50 },
  { name: "Research Methodology", category: "Labs & Practicals", defaultMax: 100 },
  { name: "Professional Ethics", category: "Labs & Practicals", defaultMax: 100 }
];

window.EXAM_PRESETS = [
  "Unit Test 1",
  "Unit Test 2",
  "Internal 1",
  "Internal 2",
  "Midterm Exam",
  "Model Exam",
  "Final Exam",
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
  "Semester 7",
  "Semester 8"
];

window.SUBJECT_TIPS = {
  "Computer Science & IT": [
    "Code concepts from scratch without looking at notes, then trace edge cases.",
    "Draw diagrams for algorithms, trees, ER schemas, or OS state transitions.",
    "Solve 5 timed previous-year/LeetCode-style problems on weak topics."
  ],
  "Engineering": [
    "Practice numerical derivations step-by-step and maintain a formula sheet.",
    "Sketch labeled circuit/free-body/block diagrams to lock in visual memory.",
    "Redo solved examples first without peeking, then tackle unseen variations."
  ],
  "Science & Math": [
    "Build a one-page formula/reaction sheet and review it for 10 minutes daily.",
    "Solve mixed problem sets to build speed and accuracy under exam pressure.",
    "Use active recall—explain each theorem or law out loud in simple words."
  ],
  "Commerce & Business": [
    "Practice journal entries, ledgers, and balance sheets with timed drills.",
    "Summarize laws, sections, and definitions into crisp bullet flashcards.",
    "Link theory answers to real-world company examples for higher marks."
  ],
  "Arts & Humanities": [
    "Use mind maps and timelines to connect causes, themes, and thinkers.",
    "Structure long answers as Intro → 3–4 Key Points with examples → Conclusion.",
    "Teach key concepts aloud in 2-minute summaries to test recall."
  ],
  "Labs & Practicals": [
    "Re-run experiments and verify output screenshots/observations beforehand.",
    "Prepare concise viva notes covering purpose, complexity, and edge cases.",
    "Document clean code/steps so your record book boosts internal marks."
  ],
  "Core & School": [
    "Break chapters into 25-minute Pomodoro sprints with 5-minute breaks.",
    "Practice 10 minutes of active recall flashcards before starting new topics.",
    "Attempt past exam papers under strict time limits every weekend."
  ]
};

window.findSubjectMeta = function (subjectName) {
  const clean = (subjectName || "").trim().toLowerCase();
  return (
    window.SUBJECT_CATALOG.find((s) => s.name.toLowerCase() === clean) || {
      name: (subjectName || "").trim(),
      category: "Core & School",
      defaultMax: 100,
      isCustom: true
    }
  );
};
