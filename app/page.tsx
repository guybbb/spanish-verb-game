import Home from "@/_components/Home/home"
import AuthStatus from "./_components/AuthStatus"

export default function Page() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <header className="sticky top-0 z-10 bg-white shadow-md">
        <AuthStatus />
      </header>
      <main className="flex-grow p-8">
        <Home />
      </main>
    </div>
  )
}