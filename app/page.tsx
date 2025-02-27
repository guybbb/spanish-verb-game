import Home from "@/_components/Home/home"
import AuthStatus from "./_components/AuthStatus"
import styles from "./page.module.css"

export default function Page() {
  return (
    <div className={styles.quizLayout}>
      <header className={styles.quizHeader}>
        <AuthStatus />
      </header>
      <main className={styles.quizMain}>
        <Home />
      </main>
    </div>
  )
}