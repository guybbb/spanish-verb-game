import { auth, signIn, signOut } from "@/auth"

export default async function AuthStatus() {
  const session = await auth()

  async function handleSignInGoogle() {
    "use server"
    await signIn("google")
  }

  async function handleSignOut() {
    "use server"
    await signOut()
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-lg bg-white shadow-lg max-w-md mx-auto my-8">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Welcome!</h2>
        <p className="text-gray-600 mb-6">Sign in to track your progress</p>
        <form action={handleSignInGoogle}>
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 rounded-lg 
                     text-gray-700 font-medium shadow-sm hover:bg-gray-50 transition-colors
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >            
            Sign in with Google
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between p-4 bg-white shadow-sm">
      <p className="text-gray-700">
        Signed in as{" "}
        <span className="font-medium text-gray-900">{session.user?.email}</span>
      </p>
      <form action={handleSignOut}>
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border 
                   border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none 
                   focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Sign out
        </button>
      </form>
    </div>
  )
}