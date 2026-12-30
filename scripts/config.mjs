// Repositories left out of the profile entirely: projects, commits and languages.
export const HIDDEN = ['gorengan-24-jam-roblox'];

// Projects written up on the profile, in this order. Text comes from each project's own README.
export const PROJECTS = [
  { repo: 'Food-Delivery-Time-Prediction', title: 'Delivery Time Estimator', ml: true, tools: ['Python', 'scikit-learn', 'NumPy', 'pandas', 'Streamlit'],
    text: 'Linear regression whose coefficients are tuned by a genetic algorithm. It misses by 6.56 minutes on average, against 6.79 for linear regression alone.' },
  { repo: 'antiMBD-Makan-Budget-Diam-diam-', title: 'antiMBD', ml: true, tools: ['Python', 'scikit-learn', 'FastAPI', 'React', 'Docker'],
    text: 'An Isolation Forest trained on normal transactions flags unusual spending. An agent then gathers the evidence, and a person makes the call.' },
  { repo: 'food-delivery-prediction', title: 'Fast, Medium or Slow', ml: true, tools: ['Python', 'scikit-learn', 'pandas', 'Matplotlib', 'Streamlit'],
    text: 'A decision tree sorts deliveries into three speeds and a KNN regressor predicts the minutes, with an ablation study of what each feature adds.' },
  { repo: 'Project-Simple-ETL-with-Pandas', title: 'Simple ETL with Pandas', ml: true, tools: ['Python', 'pandas'],
    text: 'Cleans, structures and standardises hackathon participant data.' },
  { repo: 'Yannn610/self-ordering-system-sabangdoor-ippl', title: 'SABANGDOR', tools: ['JavaScript', 'Supabase', 'PostgreSQL'],
    text: 'Self-ordering and point of sale for a dimsum outlet, built with a team.' },
  { repo: 'interactive-sales-dashboard-with-IBM-Bob', title: 'Sales Analytics 2024', tools: ['JavaScript', 'HTML'],
    text: 'A sales dashboard with live filters and Chart.js charts.' },
];

export const TOOLS = [
  ['Machine learning', ['Python', 'scikit-learn', 'pandas', 'NumPy', 'Matplotlib', 'Streamlit', 'PostgreSQL']],
  ['Also used', ['FastAPI', 'Docker', 'Supabase', 'React', 'JavaScript', 'Vite', 'Node.js', 'Express', 'Go', 'PHP', 'HTML', 'CSS', 'Bootstrap']],
  ['Everyday', ['VS Code', 'GitHub', 'Notion']],
];

const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons';
const icon = (name, dark) => ({ light: `${DEVICON}/${name}/${name}-original.svg`, dark: dark ? `https://cdn.simpleicons.org/${dark}/white` : `${DEVICON}/${name}/${name}-original.svg` });
// Logos that are nearly black get a white version for dark mode.
export const LOGOS = {
  Python: icon('python'), 'scikit-learn': icon('scikitlearn'), pandas: icon('pandas', 'pandas'), NumPy: icon('numpy'), Matplotlib: icon('matplotlib'),
  Streamlit: icon('streamlit'), PostgreSQL: icon('postgresql'), PLpgSQL: icon('postgresql'), FastAPI: icon('fastapi'), Docker: icon('docker'), Dockerfile: icon('docker'),
  Supabase: icon('supabase'), React: icon('react'), JavaScript: icon('javascript'), Vite: icon('vitejs'), 'Node.js': icon('nodejs'), Express: icon('express', 'express'),
  Go: icon('go'), PHP: icon('php'), HTML: icon('html5'), CSS: icon('css3'), Bootstrap: icon('bootstrap'), PowerShell: icon('powershell'),
  'VS Code': icon('vscode'), GitHub: icon('github', 'github'), Notion: icon('notion', 'notion'),
};
