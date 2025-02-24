#!/bin/bash

# Step 1: Verify all API routes are migrated
mkdir -p app/api/{generateExample,getCache,storeCache,getProgress,storeProgress}

# Step 2: Move and transform API routes
for api_file in src/pages/api/*.js; do
  filename=$(basename "$api_file" .js)
  cp "$api_file" "app/api/$filename/route.ts"
done

# Step 3: Move components and utils
mkdir -p app/_components
cp -r src/components/* app/_components/
mkdir -p app/lib
cp -r src/utils/* app/lib/

# Step 4: Move styles
cp src/styles/globals.css app/globals.css

# Step 5: Verify all files are migrated
echo "Verifying migration..."
files_to_check=(
  "app/api/generateExample/route.ts"
  "app/api/getCache/route.ts"
  "app/api/storeCache/route.ts"
  "app/api/getProgress/route.ts"
  "app/api/storeProgress/route.ts"
  "app/layout.tsx"
  "app/page.tsx"
  "app/globals.css"
)

all_files_exist=true
for file in "${files_to_check[@]}"; do
  if [ ! -f "$file" ]; then
    echo "Missing file: $file"
    all_files_exist=false
  fi
done

if [ "$all_files_exist" = true ]; then
  echo "All files successfully migrated. Removing src directory..."
  rm -rf src
else
  echo "Migration incomplete. Please check missing files before removing src directory."
  exit 1
fi

# Step 6: Create root layout (incorporating _app.js and _document.js functionality)
cat > app/layout.tsx << 'EOF'
import { Inter } from "next/font/google"
import "./globals.css"
import { loadProgressWithSync } from "@/lib/generateQuestions"

const inter = Inter({ subsets: ["latin"] })

export const metadata = {
  title: "Spanish Verbs Game",
  description: "Interactive web application to help users practice Spanish verb conjugations",
}

async function initializeProgress() {
  // Move client-side logic to server component
  const userId = "user123" // Replace with real user logic
  await loadProgressWithSync(userId)
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await initializeProgress()
  
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>{children}</body>
    </html>
  )
}
EOF

# Step 7: Create main page
cat > app/page.tsx << 'EOF'
import Home from "@/app/_components/Home/home"

export default function Page() {
  return <Home />
}
EOF

# Step 8: Update configuration files
cat > tailwind.config.ts << 'EOF'
import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./_components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [],
}

export default config
EOF

# Step 9: Update tsconfig.json
cat > tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
EOF

# Step 10: Install required dependencies
npm install @types/react @types/react-dom @types/node typescript --save-dev

echo "Migration script completed. Please:"
echo "1. Implement the API route handlers in app/api/**/route.ts"
echo "2. Add 'use client' directive to client components"
echo "3. Update import paths to use @/app/*"
echo "4. Test the application thoroughly"
echo "5. After testing, run: rm -rf src" 