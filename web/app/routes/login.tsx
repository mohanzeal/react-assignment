import { useState, type FormEvent } from "react"
import { ArrowRight, LockKeyhole } from "lucide-react"
import { useNavigate } from "react-router"
import { Button } from "~/components/ui/button"
import { useAppDispatch } from "~/store"
import { setCredentials } from "~/store/auth-slice"

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000"

export default function LoginRoute() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [email, setEmail] = useState("admin@abc-insurance.demo")
  const [password, setPassword] = useState("Admin@123")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)

    try {
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || "Unable to sign in.")
      dispatch(setCredentials({ token: payload.token, user: payload.user }))
      navigate("/dashboard")
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="mx-auto flex min-h-[calc(100svh-10rem)] max-w-md items-center">
      <div className="w-full rounded-2xl border bg-card p-7 shadow-sm sm:p-9">
        <div className="mb-8 flex justify-center items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Sign in
          </h1>
           
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-medium">
            Email
            <input
              className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            Password
            <input
              className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button 
          type={'submit'}
          className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
            {!isSubmitting && <ArrowRight className="size-4" />}
          </Button>
        </form>
      </div>
    </section>
  )
}
