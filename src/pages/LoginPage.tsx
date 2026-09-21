import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import tradenxtLogoWhite from '@/assets/tradenxt-logo-white.svg'
import tradenxtLogoDark from '@/assets/tradenxt-logo-dark.svg'

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginType, setLoginType] = useState<'branch' | 'central'>('branch')
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const DEMO_CREDENTIALS = { email: 'cxo@tradenxt.in', password: 'password123' }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (formData.email === DEMO_CREDENTIALS.email && formData.password === DEMO_CREDENTIALS.password) {
      setLoading(false)
      navigate('/cxodemo')
      return
    }

    try {
      await login(formData.email, formData.password, loginType)
      navigate('/home')
    } catch (error: any) {
      console.error('Login error:', error)
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          error.message ||
                          'Login failed. Please check your credentials.'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleCentralAdminClick = () => {
    setLoginType('central')
    setFormData({ email: '', password: '' })
    setError('')
  }

  const handleBranchAdminClick = () => {
    setLoginType('branch')
    setFormData({ email: '', password: '' })
    setError('')
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Section - Hero */}
      <div className="relative flex-1 flex flex-col justify-center items-center p-8 lg:p-12 overflow-hidden" style={{ background: 'linear-gradient(160deg, hsl(215, 80%, 40%) 0%, hsl(225, 70%, 25%) 40%, hsl(230, 60%, 12%) 100%)' }}>
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
        
        <div className="relative z-10 text-center max-w-lg">
          <img src={tradenxtLogoWhite} alt="TradeNXT ™" className="h-20 mx-auto mb-6" />
          <h1 className="text-white text-3xl lg:text-4xl font-semibold mb-3">
            Welcome to TradeNXT ™ 🚀
          </h1>
          <p className="text-white text-base lg:text-lg mb-6">
            India's Omnichannel B2B Procurement
            <br />
            Aggregator Platform
          </p>

          {/* Feature Card */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-5 text-left">
            <div className="flex items-start gap-3 mb-2">
              <span className="text-xl">💡</span>
              <h3 className="text-gray-900 font-semibold text-base">
                Zero Inventory. Back-to-Back Fulfillment. Zero Leakage 😊
              </h3>
            </div>
            <p className="text-gray-700 text-xs leading-relaxed">
              TradeNXT ™ transforms enterprise procurement by eliminating fragmented vendor management, budget overruns, and manual order chaos. Our platform aggregates verified vendors, consolidates orders daily, and delivers unified monthly billing—all through seamless Web + Mobile channels.
            </p>
          </div>

          {/* Pagination dots */}
          <div className="flex gap-2 mt-8 justify-center">
            <div className="w-2 h-2 rounded-full bg-white" />
            <div className="w-2 h-2 rounded-full bg-white/40" />
            <div className="w-2 h-2 rounded-full bg-white/40" />
          </div>
        </div>

        {/* Footer */}
        <div className="absolute bottom-8 left-0 right-0 text-center text-white/80 text-sm">
          TradeNXT ™ | A ProcurAI Technologies Initiative
        </div>
      </div>

      {/* Right Section - Login Form */}
      <div className="flex-1 bg-white flex flex-col">
        {/* Login Form Container - Centered */}
        <div className="flex-1 flex items-center justify-center px-8 lg:px-16">
          <div className="w-full max-w-[340px] text-center">
            {/* Logo */}
            <div className="mb-6">
              <img 
                src={tradenxtLogoDark} 
                alt="TradeNXT ™ Logo" 
                className="h-20 mx-auto"
              />
            </div>

            {/* Welcome Text */}
            <div className="mb-6">
              <h2 className="text-[#181D27] text-[23px] font-semibold leading-7 tracking-[-0.46px] mb-2">
                Welcome 👋
              </h2>
              <p className="text-xs leading-[18px]">
                <span className="text-[#535862] font-normal">Log in to the system as </span>
                <span className="text-[#313131] font-semibold">
                  {loginType === 'branch' ? 'Branch Admin' : 'Central Admin'}
                </span>
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3 rounded-lg border border-red-200 bg-red-50 text-left">
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5 mb-6">
              {/* Email Field */}
              <div className="relative">
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full h-[37px] px-3 rounded-lg border-2 border-primary-400 bg-white text-foreground text-xs font-normal outline-none focus:border-primary-500 transition-colors text-left"
                  placeholder="Enter your email"
                  required
                />
              </div>

              {/* Password Field */}
              <div className="space-y-1">
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full h-[37px] px-3 pr-10 rounded-lg border-2 border-border bg-white text-foreground text-xs font-normal outline-none focus:border-primary-400 transition-colors text-left"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 text-[#616161]" />
                    ) : (
                      <Eye className="w-5 h-5 text-[#616161]" />
                    )}
                  </button>
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => alert('Please contact your administrator to reset your password.')}
                    className="text-[#535862] text-xs font-normal leading-[18px] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              {/* Login Button */}
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-[8px] px-[15px] rounded-lg gradient-brand text-white text-xs font-semibold leading-5 shadow-brand hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Login'
                )}
              </button>

              {/* OR Divider */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-[1px] bg-[#E4E4E4]" />
                <span className="text-[#9E9E9E] text-[10px] font-medium leading-4">OR</span>
                <div className="flex-1 h-[1px] bg-[#E4E4E4]" />
              </div>

              {/* Toggle Login Type Button */}
              {loginType === 'branch' ? (
                <button 
                  type="button"
                  onClick={handleCentralAdminClick}
                  className="w-full py-[8px] px-3 rounded-lg border border-[#E5E5E5] text-[#414651] text-xs font-medium leading-5 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Login as Central Admin
                </button>
              ) : (
                <button 
                  type="button"
                  onClick={handleBranchAdminClick}
                  className="w-full py-[8px] px-3 rounded-lg border border-[#E5E5E5] text-[#414651] text-xs font-medium leading-5 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Login as Branch Admin
                </button>
              )}
            </form>


            {/* Sign Up Link */}
            <p className="text-xs leading-[18px]">
              <span className="text-[#1A1A1A] font-normal">New to TradeNXT ™? </span>
              <a
                href={`${import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'}/client-login`}
                className="text-primary font-semibold hover:underline"
              >
                Contact your administrator
              </a>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="h-20 px-8 flex items-center justify-between border-t border-gray-100">
          <button className="flex items-center gap-1.5 text-primary text-sm font-normal leading-5 hover:underline">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10.9375 14.0625C10.9375 14.2479 10.8825 14.4292 10.7795 14.5833C10.6765 14.7375 10.5301 14.8577 10.3588 14.9286C10.1875 14.9996 9.99896 15.0182 9.81711 14.982C9.63525 14.9458 9.4682 14.8565 9.33709 14.7254C9.20598 14.5943 9.11669 14.4273 9.08052 14.2454C9.04434 14.0635 9.06291 13.875 9.13387 13.7037C9.20482 13.5324 9.32499 13.386 9.47916 13.283C9.63333 13.18 9.81458 13.125 10 13.125C10.2486 13.125 10.4871 13.2238 10.6629 13.3996C10.8387 13.5754 10.9375 13.8139 10.9375 14.0625ZM10 5.625C8.27657 5.625 6.875 6.88672 6.875 8.4375V8.75C6.875 8.91576 6.94085 9.07473 7.05806 9.19194C7.17527 9.30915 7.33424 9.375 7.5 9.375C7.66576 9.375 7.82473 9.30915 7.94194 9.19194C8.05915 9.07473 8.125 8.91576 8.125 8.75V8.4375C8.125 7.57812 8.96641 6.875 10 6.875C11.0336 6.875 11.875 7.57812 11.875 8.4375C11.875 9.29687 11.0336 10 10 10C9.83424 10 9.67527 10.0658 9.55806 10.1831C9.44085 10.3003 9.375 10.4592 9.375 10.625V11.25C9.375 11.4158 9.44085 11.5747 9.55806 11.6919C9.67527 11.8092 9.83424 11.875 10 11.875C10.1658 11.875 10.3247 11.8092 10.4419 11.6919C10.5592 11.5747 10.625 11.4158 10.625 11.25V11.1937C12.05 10.932 13.125 9.79531 13.125 8.4375C13.125 6.88672 11.7234 5.625 10 5.625ZM18.125 10C18.125 11.607 17.6485 13.1779 16.7557 14.514C15.8629 15.8502 14.594 16.8916 13.1093 17.5065C11.6247 18.1215 9.99099 18.2824 8.41489 17.9689C6.8388 17.6554 5.39106 16.8815 4.25476 15.7452C3.11846 14.6089 2.34463 13.1612 2.03112 11.5851C1.71762 10.009 1.87852 8.37535 2.49348 6.8907C3.10844 5.40605 4.14985 4.1371 5.486 3.24431C6.82214 2.35152 8.39303 1.875 10 1.875C12.1542 1.87727 14.2195 2.73403 15.7427 4.25727C17.266 5.78051 18.1227 7.84581 18.125 10ZM16.875 10C16.875 8.64025 16.4718 7.31104 15.7164 6.18045C14.9609 5.04987 13.8872 4.16868 12.631 3.64833C11.3747 3.12798 9.99238 2.99183 8.65876 3.2571C7.32514 3.52237 6.10013 4.17715 5.13864 5.13864C4.17716 6.10013 3.52238 7.32513 3.2571 8.65875C2.99183 9.99237 3.12798 11.3747 3.64833 12.6309C4.16868 13.8872 5.04987 14.9609 6.18046 15.7164C7.31105 16.4718 8.64026 16.875 10 16.875C11.8227 16.8729 13.5702 16.1479 14.8591 14.8591C16.1479 13.5702 16.8729 11.8227 16.875 10Z" fill="#0055BD"/>
            </svg>
            Need Help?
          </button>
          <p className="text-[#7D7D7D] text-sm font-normal leading-5 hidden lg:block">
            Copyright 2026 © ProcurAI Technologies Pvt. Ltd.
          </p>
        </div>
      </div>
    </div>
  )
}
