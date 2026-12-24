export const siteConfig = {
  name: "Rishikesh Mankar",
  role: "Data Scientist & AI Engineer",
  url: "https://jughead007.github.io/portfolio/",
  email: "hrishimankar70@gmail.com",
  linkedin: "https://linkedin.com/in/rishikesh-mankar",
  github: "https://github.com/Jughead007",
  location: "Pune, India",
  intro:
    "I teach machines to see and to read. I'm a data scientist in Pune working on computer vision and language models.",
  now: "At Rotten Grapes I work on the backend of a chatbot platform and a pipeline that turns plain-language questions into SQL, with GIS routing.",
  contact:
    "I'm open to data science and AI engineering roles, and to freelance work. Email is the best way to reach me.",
};

export type Project = {
  scene: "cat" | "crowd" | "hand" | "star" | "graph" | "face";
  title: string;
  description: string;
  stack: string[];
  repoUrl: string;
  results?: {
    caption: string;
    columns: string[];
    rows: { label: string; values: string[] }[];
  };
};

export const projects: Project[] = [
  {
    scene: "cat",
    title: "Cat detection",
    description:
      "I fine-tuned two YOLOv8 models on a small dataset of 139 training images. The larger one overfit early, so I trained a smaller one on an augmented set of 556. It runs faster, but the larger model is still more accurate.",
    stack: ["YOLOv8", "Albumentations", "Python"],
    repoUrl: "https://github.com/Jughead007/cat_detection_model",
    results: {
      caption: "Measured on 43 validation images",
      columns: ["YOLOv8m", "YOLOv8s, augmented"],
      rows: [
        { label: "mAP@50", values: ["0.796", "0.697"] },
        { label: "Time per image", values: ["29.3 ms", "17.8 ms"] },
        { label: "Model size", values: ["52.0 MB", "22.5 MB"] },
      ],
    },
  },
  {
    scene: "crowd",
    title: "People counter",
    description:
      "Counts people entering and leaving through a line drawn across a video. YOLOv10 finds each person, DeepSORT keeps track of who is who, and the count changes when someone crosses.",
    stack: ["YOLOv10", "DeepSORT", "OpenCV"],
    repoUrl: "https://github.com/Jughead007/People_Counter-using-CV",
  },
  {
    scene: "hand",
    title: "Hand gesture recognition",
    description:
      "Finds hands in a webcam feed, tracks them between frames and labels the gesture each one is making. The annotated video streams to a browser page.",
    stack: ["ONNX Runtime", "OC-SORT", "OpenCV", "Flask"],
    repoUrl: "https://github.com/Jughead007/Hand-Gesture-Recognition",
  },
  {
    scene: "star",
    title: "Fynd feedback dashboard",
    description:
      "An internship assignment. Customers leave a star rating and a short review, and Gemini writes the reply. Admins get a second dashboard with a summary and suggested actions for every submission.",
    stack: ["FastAPI", "Gemini API", "Jinja2"],
    repoUrl: "https://github.com/Jughead007/Fynd_Dashboard",
  },
  {
    scene: "graph",
    title: "Semantic search and knowledge graph",
    description:
      "A take-home task in two parts: search a set of documents by meaning, then do the same over a small knowledge graph by turning its facts into sentences.",
    stack: ["ChromaDB", "Sentence Transformers", "RDFLib"],
    repoUrl: "https://github.com/Jughead007/AI_Intern-Task",
  },
  {
    scene: "face",
    title: "Sentiment predictor",
    description:
      "Predicts the sentiment of a sentence, or of a whole CSV of reviews at once. A Streamlit front end calls the model through a Flask API.",
    stack: ["XGBoost", "Flask", "Streamlit"],
    repoUrl: "https://github.com/Jughead007/Deploy",
  },
];

export const moreProjects = [
  { title: "MNIST classifier", url: "https://github.com/Jughead007/MNIST_Task" },
  { title: "Sentiment prompts", url: "https://github.com/Jughead007/Prompts" },
  { title: "PolicyBazaar scraper", url: "https://github.com/Jughead007/Scraper" },
];

export const experience = [
  {
    role: "Jr. Data Scientist",
    place: "Rotten Grapes Pvt Ltd.",
    dates: "Jun 2026 – Present",
    description:
      "Backend systems for an AI chatbot platform, and a natural-language-to-SQL pipeline with GIS routing.",
  },
  {
    role: "Data Science Intern",
    place: "Pivotchain Solutions",
    dates: "Jan 2026 – Apr 2026",
    description:
      "Built an evaluation pipeline for a number-plate recognition (ANPR) system, and REST APIs in Flask and FastAPI.",
  },
  {
    role: "Data Science & AI Intern",
    place: "Insyght Analytics",
    dates: "Jun 2025 – Oct 2025",
    description:
      "Automated car insurance quote extraction with Selenium and curl_cffi, cutting retrieval time by 83%.",
  },
  {
    role: "Data Science & AI Intern",
    place: "Experiential ETC",
    dates: "Feb 2025 – Apr 2025",
    description:
      "Annotated images for YOLO object detection and built a customer footfall system that tracks movement with DeepSORT.",
  },
];

export const education = [
  {
    role: "M.Sc. Data Science",
    place: "Fergusson College, Pune",
    dates: "2023 – 2025",
    description: "CGPA 8.3",
  },
  {
    role: "B.Sc. Statistics",
    place: "RYK Science College, Nashik",
    dates: "2020 – 2023",
    description: "CGPA 8.6",
  },
];

export const skills = [
  { category: "Machine learning", items: ["Python", "PyTorch", "scikit-learn", "Pandas", "NumPy"] },
  { category: "Computer vision", items: ["OpenCV", "YOLO", "MediaPipe", "Object detection and tracking"] },
  { category: "Language models", items: ["RAG pipelines", "Prompt engineering", "Gemini API", "LangChain"] },
  { category: "NLP", items: ["Sentiment analysis", "Text classification"] },
  { category: "Engineering", items: ["FastAPI", "Streamlit", "Jinja2", "Git", "Docker", "Kubernetes", "SQL", "MongoDB"] },
];
