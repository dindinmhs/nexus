import { useState } from "react";
import { useNavigate } from "react-router";
import { Eye, EyeOff, LogIn, AlertCircle } from "lucide-react";
import { api } from "~/lib/api";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api.login(email, password);
      localStorage.setItem("nexus_token", result.accessToken);
      localStorage.setItem("nexus_user", JSON.stringify(result.user));

      // Redirect berdasarkan role
      const defaultRoutes: Record<string, string> = {
        ADMIN: "/dashboard",
        OPS_MANAGER: "/dashboard",
        WAREHOUSE_SUPERVISOR: "/inventory",
        CARRIER: "/incidents",
      };
      navigate(defaultRoutes[result.user.role] || "/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login gagal. Periksa email dan password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex login-gradient">
      {/* Left: Branding */}
      <div className="hidden lg:flex flex-1 flex-col justify-center items-center px-12">
        <div className="max-w-md text-center">
          <img src="/logo.png" alt="NEXUS" className="h-28 mx-auto mb-8" />
          <h1 className="text-4xl font-bold mb-3 tracking-tight" style={{ color: "var(--ink)", fontFamily: "var(--font-display)" }}>
            See Everything.<br />
            <span style={{ color: "var(--port-blue)" }}>Predict Anything.</span><br />
            Decide Faster.
          </h1>
          <p className="text-sm mt-6 leading-relaxed" style={{ color: "#5B6159" }}>
            Platform kecerdasan rantai pasok berbasis AI Multi-Agent.
            Monitor, prediksi, dan ambil keputusan secara real-time.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-8">
            {["6 AI Agents", "Real-time Map", "Decision Engine", "TTS Voice"].map((f) => (
              <span key={f} className="px-3 py-1 rounded-full text-xs font-medium border" style={{ background: "white", color: "#5B6159", borderColor: "var(--kraft-line)" }}>
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl p-8 animate-fade-in-up" style={{ border: "1px solid var(--kraft-line)", boxShadow: "0 8px 24px rgba(30,36,34,0.08)" }}>
            <div className="text-center mb-8">
              <div className="lg:hidden mb-4">
                <img src="/logo.png" alt="NEXUS" className="h-16 mx-auto" />
              </div>
              <h2 className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
                Selamat Datang
              </h2>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                Masuk ke dashboard NEXUS
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg mb-6 text-sm animate-fade-in"
                style={{ background: "var(--color-danger-light)", color: "var(--color-danger)" }}>
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-primary)" }}>
                  Email
                </label>
                <input
                  type="email"
                  className="input"
                  placeholder="admin@nexus.co.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  id="login-email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-primary)" }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="input pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    id="login-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn w-full btn-lg"
                style={{ background: "var(--port-blue)", color: "white" }}
                id="login-submit"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Masuk...
                  </span>
                ) : (
                  <>
                    <LogIn size={18} />
                    Masuk
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 p-4 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
              <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-text-secondary)" }}>
                Demo Credentials:
              </p>
              <div className="space-y-2 text-xs font-mono" style={{ color: "var(--color-text-secondary)" }}>
                <div className="flex justify-between cursor-pointer hover:text-primary-500 transition-colors"
                  onClick={() => { setEmail("admin@nexus.co.id"); setPassword("admin123"); }}>
                  <span>Admin</span>
                  <span>admin@nexus.co.id</span>
                </div>
                <div className="flex justify-between cursor-pointer hover:text-primary-500 transition-colors"
                  onClick={() => { setEmail("rini@nexus.co.id"); setPassword("ops123"); }}>
                  <span>Ops Manager</span>
                  <span>rini@nexus.co.id</span>
                </div>
                <div className="flex justify-between cursor-pointer hover:text-primary-500 transition-colors"
                  onClick={() => { setEmail("agus@nexus.co.id"); setPassword("warehouse123"); }}>
                  <span>Supervisor</span>
                  <span>agus@nexus.co.id</span>
                </div>
                <div className="flex justify-between cursor-pointer hover:text-primary-500 transition-colors"
                  onClick={() => { setEmail("joko@carrier.co.id"); setPassword("carrier123"); }}>
                  <span>Carrier</span>
                  <span>joko@carrier.co.id</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
