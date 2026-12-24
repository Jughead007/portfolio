export const siteConfig = {
  name: "Rishikesh Mankar",
  role: "AI Engineer",
  url: "https://jughead007.github.io/portfolio/",
  email: "hrishimankar70@gmail.com",
  linkedin: "https://linkedin.com/in/rishikesh-mankar",
  github: "https://github.com/Jughead007",
  location: "Pune, India",
  intro:
    "I teach machines to see, read and map. I'm an AI engineer in Pune, taking language, vision and geospatial models from prototype to production.",
  contact:
    "I'm looking for AI Engineer and Forward Deployed Engineer roles, and I'm open to freelance work. Email is the best way to reach me.",
};

export type Project = {
  scene: "town" | "pages" | "cat" | "crowd" | "hand" | "star" | "graph" | "face";
  title: string;
  description: string;
  stack: string[];
  /** Leave out when the code is not public. */
  repoUrl?: string;
  linkLabel?: string;
  status?: string;
  results?: {
    caption: string;
    columns: string[];
    rows: { label: string; values: string[] }[];
  };
};

export const projects: Project[] = [
  {
    scene: "town",
    title: "Mapping from above",
    description:
      "I'm working with Vision Transformer (ViT) and SAM 3 models to turn overhead imagery into maps: building footprints, road networks, and land use and land cover (LULC). Pick a layer to see each one.",
    stack: ["ViT", "SAM 3", "Segmentation", "GIS"],
    status: "In progress",
  },
  {
    scene: "pages",
    title: "Document workflow automation",
    description:
      "A pipeline that reads a document, splits it into chunks, then summarises, critiques and refines the result. PaddleOCR recognises the characters, and a StateGraph workflow runs the steps in order.",
    stack: ["LangChain", "Hugging Face", "PaddleOCR", "PyPDF"],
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
    scene: "face",
    title: "Sentiment analysis",
    description:
      "I trained Logistic Regression, Random Forest and Decision Tree classifiers on Twitter data with PySpark, reaching 87.8% validation accuracy. A separate Streamlit app predicts a single sentence or a whole CSV of reviews.",
    stack: ["PySpark", "Spark MLlib", "Streamlit", "Flask"],
    repoUrl: "https://github.com/Jughead007/Deploy",
    linkLabel: "View the app code",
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
    scene: "graph",
    title: "Semantic search and knowledge graph",
    description:
      "A take-home task in two parts: search a set of documents by meaning, then do the same over a small knowledge graph by turning its facts into sentences.",
    stack: ["ChromaDB", "Sentence Transformers", "RDFLib"],
    repoUrl: "https://github.com/Jughead007/AI_Intern-Task",
  },
  {
    scene: "hand",
    title: "Hand gesture recognition",
    description:
      "Finds hands in a webcam feed, tracks them between frames and labels the gesture each one is making. The annotated video streams to a browser page.",
    stack: ["ONNX Runtime", "OC-SORT", "OpenCV", "Flask"],
    repoUrl: "https://github.com/Jughead007/Hand-Gesture-Recognition",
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
    points: [
      "Building a pipeline that turns plain-language questions into SQL, with dedicated routing for GIS queries, and the async FastAPI and PostgreSQL backend of the chatbot platform around it.",
      "Making the model and architecture decisions on Maarg-AI. Benchmarked GPUs on RunPod and brought inference to 120 FPS on an RTX 5090.",
      "Trained KNN and Random Forest models on Tessera embeddings, at 70% accuracy so far.",
      "Leading 3 interns on fair-hotosm and 4 on Maarg-AI v2.",
    ],
  },
  {
    role: "Data Science Intern",
    place: "Pivotchain Solutions",
    dates: "Jan 2026 – Apr 2026",
    points: [
      "Built an evaluation pipeline for a number-plate recognition (ANPR) system with a fellow intern.",
      "Collected 25,000+ images and coordinated their annotation.",
      "Deployed model APIs in Flask and FastAPI, and containerised services with Docker.",
    ],
  },
  {
    role: "Data Science & AI Intern",
    place: "Insyght Analytics",
    dates: "Jun 2025 – Oct 2025",
    points: [
      "Automated car insurance quote extraction, then cut it from 30 minutes to 5 by replacing browser automation with direct API requests.",
    ],
  },
  {
    role: "Data Science & AI Intern",
    place: "Experiential ETC",
    dates: "Feb 2025 – Apr 2025",
    points: [
      "Annotated 1,000+ images and trained a YOLOv8 detector to 0.78 mAP@0.5.",
      "Built a footfall system that tracks how customers move through CCTV footage, using DeepSORT.",
    ],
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
  { category: "Language models", items: ["LLMs", "NL2SQL", "RAG pipelines", "LangChain", "Hugging Face", "Embeddings", "Gemini API"] },
  { category: "Computer vision", items: ["ViT", "SAM 3", "YOLOv8", "YOLOv10", "DeepSORT", "OpenCV", "MediaPipe", "PaddleOCR"] },
  { category: "Machine learning", items: ["PyTorch", "scikit-learn", "PySpark (MLlib)", "KNN", "Random Forest", "Pandas", "NumPy"] },
  { category: "Backend", items: ["FastAPI", "Flask", "REST APIs", "Streamlit", "Selenium", "curl_cffi"] },
  { category: "Deployment", items: ["Docker", "Kubernetes (basics)", "RunPod (GPU)", "Cloudflare R2", "Git"] },
  { category: "Languages and data", items: ["Python", "SQL", "PostgreSQL", "MongoDB"] },
];
