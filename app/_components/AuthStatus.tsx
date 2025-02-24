import { auth, signIn, signOut } from "@/auth"
import { UserCircle } from "@phosphor-icons/react/dist/ssr"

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
      <div className="flex justify-end p-3 bg-white"> 
        <form action={handleSignInGoogle}>
          <button
            type="submit"
            className="group relative flex justify-center py-2 px-4 border border-gray-300 text-sm font-medium rounded-md text-gray-800 bg-white hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors shadow-sm" 
          >            
            Sign in with Google
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="flex justify-end items-center p-3 bg-white"> 
      <div className="flex items-center gap-3"> 
        <span className="text-sm text-gray-800 font-medium"> 
          {session.user?.name || session.user?.email}
        </span>
        <UserCircle className="w-6 h-6 text-gray-700" weight="thin" /> 
        <form action={handleSignOut} className="ml-1"> 
          <button
            type="submit"
            className="text-sm text-red-600 hover:text-gray-800 font-normal" 
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  )
}