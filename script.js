// ─────────────────────────────────────────────────
// SUPABASE SETUP
// ─────────────────────────────────────────────────
const SUPABASE_URL = 'https://jpzgbcmfhmxtkabttmqb.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwemdiY21maG14dGthYnR0bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5NzU1NjgsImV4cCI6MjA4NzU1MTU2OH0.xrLtjISycQXqNH8MTSwoyPnGfN3xC9-21y6TiFBWsTs'

// Wait for the page to fully load before initialising Supabase
let supabaseClient

document.addEventListener('DOMContentLoaded', () => {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  checkAuth()
  initPage()

  // Load page specific database data
  if (page === 'playlists.html') initPlaylistsPage()
  if (page === 'settings.html') loadSettingsFromDatabase()
  if (protectedPages.includes(page)) updateSidebar()
})
// Setup PDF.js worker
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
}


// ─────────────────────────────────────────────────
// FIGURE OUT WHICH PAGE WE ARE ON
// ─────────────────────────────────────────────────

const page = window.location.pathname.split('/').pop() || 'index.html'


// ─────────────────────────────────────────────────
// PROTECT DASHBOARD PAGES
// If user is NOT logged in and tries to visit
// dashboard, playlists or settings — send them
// back to login page
// ─────────────────────────────────────────────────

const protectedPages = ['dashboard.html', 'playlists.html', 'settings.html']
const authPages = ['login.html', 'signup.html']

async function checkAuth() {
  try {
    const { data: { session } } = await supabaseClient.auth.getSession()

    if (protectedPages.includes(page)) {
      if (!session) {
        window.location.href = 'login.html'
        return
      }
      loadUserInfo(session.user)
    }

    if (authPages.includes(page)) {
      if (session) {
        window.location.href = 'dashboard.html'
      }
    }
  } catch (err) {
    console.error('Auth check failed:', err)
  }
}

function initPage() {

  // ── SIGNUP PAGE ──
  if (page === 'signup.html') {
    const signupForm = document.getElementById('signupForm')
    if (signupForm) {
      signupForm.addEventListener('submit', async (e) => {
        e.preventDefault()

        const fullname = document.getElementById('fullname').value.trim()
        const email = document.getElementById('email').value.trim()
        const password = document.getElementById('password').value
        const confirmPassword = document.getElementById('confirmPassword').value

        if (password !== confirmPassword) {
          showMessage('authMessage', 'Passwords do not match. Please try again.', 'error')
          return
        }

        if (password.length < 8) {
          showMessage('authMessage', 'Password must be at least 8 characters.', 'error')
          return
        }

        const btn = document.getElementById('signupBtn')
        btn.textContent = 'Creating account...'
        btn.disabled = true

        const { data, error } = await supabaseClient.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { full_name: fullname }
          }
        })

        if (error) {
          showMessage('authMessage', error.message, 'error')
          btn.textContent = 'Create Free Account'
          btn.disabled = false
          return
        }

        showMessage('authMessage', '✅ Account created! Redirecting...', 'success')
        setTimeout(() => { window.location.href = 'dashboard.html' }, 1500)
      })
    }
  }

  // ── LOGIN PAGE ──
  if (page === 'login.html') {
    const loginForm = document.getElementById('loginForm')
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault()

        const email = document.getElementById('email').value.trim()
        const password = document.getElementById('password').value

        const btn = document.getElementById('loginBtn')
        btn.textContent = 'Logging in...'
        btn.disabled = true

        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        })

        if (error) {
          showMessage('authMessage', 'Wrong email or password. Please try again.', 'error')
          btn.textContent = 'Log In'
          btn.disabled = false
          return
        }

        showMessage('authMessage', '✅ Logged in! Redirecting...', 'success')
        setTimeout(() => { window.location.href = 'dashboard.html' }, 1000)
      })
    }

    // Forgot password
    const forgotBtn = document.getElementById('forgotPassword')
    if (forgotBtn) {
      forgotBtn.addEventListener('click', async (e) => {
        e.preventDefault()
        const email = document.getElementById('email').value.trim()

        if (!email) {
          showMessage('authMessage', 'Please enter your email address first.', 'error')
          return
        }

        const { error } = await supabaseClient.auth.resetPasswordForEmail(email)

        if (error) {
          showMessage('authMessage', error.message, 'error')
          return
        }

        showMessage('authMessage', '✅ Password reset email sent! Check your inbox.', 'success')
      })
    }
  }

  // ── LOGOUT ──
  const logoutBtn = document.getElementById('logoutBtn')
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabaseClient.auth.signOut()
      window.location.href = 'login.html'
    })
  }

  // ── DASHBOARD ──
  if (page === 'dashboard.html') {
    const notesInput = document.getElementById('notesInput')
    const charCount = document.getElementById('charCount')
    const clearBtn = document.getElementById('clearBtn')

    if (notesInput) {
      notesInput.addEventListener('input', () => {
        charCount.textContent = notesInput.value.length + ' characters'
      })
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        notesInput.value = ''
        charCount.textContent = '0 characters'
        notesInput.focus()
      })
    }
  }

  // ── SETTINGS ──
  if (page === 'settings.html') {
    const savedSpeed = localStorage.getItem('voiceSpeed')
    const savedLang = localStorage.getItem('voiceLang')
    if (savedSpeed) {
      const el = document.getElementById('voiceSpeed')
      if (el) el.value = savedSpeed
    }
    if (savedLang) {
      const el = document.getElementById('voiceLang')
      if (el) el.value = savedLang
    }
  }

  // ── PRICING PAGE ──
  if (page === 'pricing.html') {
    let isYearly = false
    const toggle = document.getElementById('billingToggle')

    if (toggle) {
      toggle.addEventListener('click', () => {
        isYearly = !isYearly
        toggle.classList.toggle('on', isYearly)

        const monthlyLabel = document.getElementById('monthlyLabel')
        const yearlyLabel = document.getElementById('yearlyLabel')
        const proPrice = document.getElementById('proPrice')
        const studentPrice = document.getElementById('studentPrice')
        const proBtn = document.getElementById('proBtn')
        const studentBtn = document.getElementById('studentBtn')

        if (isYearly) {
          monthlyLabel.classList.remove('active')
          yearlyLabel.classList.add('active')
          proPrice.innerHTML = '$40 <span>/ year</span>'
          studentPrice.innerHTML = '$24 <span>/ year</span>'
          if (proBtn) proBtn.textContent = 'Get Pro — $40/year'
          if (studentBtn) studentBtn.textContent = 'Get Student Plan — $24/year'
        } else {
          monthlyLabel.classList.add('active')
          yearlyLabel.classList.remove('active')
          proPrice.innerHTML = '$5 <span>/ month</span>'
          studentPrice.innerHTML = '$3 <span>/ month</span>'
          if (proBtn) proBtn.textContent = 'Get Pro — $5/month'
          if (studentBtn) studentBtn.textContent = 'Get Student Plan — $3/month'
        }
      })
    }

    window.toggleFaq = function(btn) {
      btn.parentElement.classList.toggle('open')
    }
  }

  // ── FILE UPLOAD & POPUP ──
  initFileUpload()
  initPopup()
}

// ─────────────────────────────────────────────────
// LOAD USER INFO INTO SIDEBAR & SETTINGS
// ─────────────────────────────────────────────────

function loadUserInfo(user) {
  // Sidebar plan badge and email
  const sidebarPlan = document.getElementById('sidebarPlan')
  const sidebarUsage = document.getElementById('sidebarUsage')

  if (sidebarPlan) sidebarPlan.textContent = 'Free Plan'
  if (sidebarUsage) sidebarUsage.textContent = '0 of 3 playlists used'

  // Settings page — show name and email
  const displayName = document.getElementById('displayName')
  const displayEmail = document.getElementById('displayEmail')

  if (displayName) {
    displayName.textContent = user.user_metadata?.full_name || 'Not set'
  }
  if (displayEmail) {
    displayEmail.textContent = user.email || 'Not set'
  }
}


// ─────────────────────────────────────────────────
// SIGNUP PAGE
// ─────────────────────────────────────────────────

if (page === 'signup.html') {
  const signupForm = document.getElementById('signupForm')

  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      // Stop the form from refreshing the page
      e.preventDefault()

      // Get what the user typed
      const fullname = document.getElementById('fullname').value.trim()
      const email = document.getElementById('email').value.trim()
      const password = document.getElementById('password').value
      const confirmPassword = document.getElementById('confirmPassword').value

      // Check passwords match
      if (password !== confirmPassword) {
        showMessage('signupMessage' in document ? 'signupMessage' : 'authMessage', 'Passwords do not match. Please try again.', 'error')
        return
      }

      // Check password length
      if (password.length < 8) {
        showMessage('authMessage', 'Password must be at least 8 characters.', 'error')
        return
      }

      // Disable button while loading
      const btn = document.getElementById('signupBtn')
      btn.textContent = 'Creating account...'
      btn.disabled = true

      // Send to Supabase
      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            full_name: fullname
          }
        }
      })

      if (error) {
        // Show error message
        showMessage('authMessage', error.message, 'error')
        btn.textContent = 'Create Free Account'
        btn.disabled = false
        return
      }

      // Success — show message then redirect
      showMessage('authMessage', '✅ Account created! Redirecting to dashboard...', 'success')

      setTimeout(() => {
        window.location.href = 'dashboard.html'
      }, 1500)
    })
  }
}


// ─────────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────────

if (page === 'login.html') {
  const loginForm = document.getElementById('loginForm')

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      // Stop the form from refreshing the page
      e.preventDefault()

      // Get what the user typed
      const email = document.getElementById('email').value.trim()
      const password = document.getElementById('password').value

      // Disable button while loading
      const btn = document.getElementById('loginBtn')
      btn.textContent = 'Logging in...'
      btn.disabled = true

      // Send to Supabase
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
      })

      if (error) {
        // Show error message
        showMessage('authMessage', 'Wrong email or password. Please try again.', 'error')
        btn.textContent = 'Log In'
        btn.disabled = false
        return
      }

      // Success — redirect to dashboard
      showMessage('authMessage', '✅ Logged in! Redirecting...', 'success')

      setTimeout(() => {
        window.location.href = 'dashboard.html'
      }, 1000)
    })
  }

  // Forgot password
  const forgotBtn = document.getElementById('forgotPassword')
  if (forgotBtn) {
    forgotBtn.addEventListener('click', async (e) => {
      e.preventDefault()
      const email = document.getElementById('email').value.trim()

      if (!email) {
        showMessage('authMessage', 'Please enter your email address first.', 'error')
        return
      }

      const { error } = await supabaseClient.auth.resetPasswordForEmail(email)

      if (error) {
        showMessage('authMessage', error.message, 'error')
        return
      }

      showMessage('authMessage', '✅ Password reset email sent! Check your inbox.', 'success')
    })
  }
}


// ─────────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────────

const logoutBtn = document.getElementById('logoutBtn')

if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await supabaseClient.auth.signOut()
    window.location.href = 'login.html'
  })
}


// ─────────────────────────────────────────────────
// SETTINGS PAGE — Edit name, email, password
// ─────────────────────────────────────────────────

let currentEditField = ''

function openEdit(field) {
  currentEditField = field
  const card = document.getElementById('editFormCard')
  const title = document.getElementById('editFormTitle')
  const label = document.getElementById('editFormLabel')
  const input = document.getElementById('editFormInput')

  if (field === 'name') {
    title.textContent = 'Edit Full Name'
    label.textContent = 'New full name'
    input.type = 'text'
    input.placeholder = 'Enter your full name'
  } else if (field === 'email') {
    title.textContent = 'Edit Email Address'
    label.textContent = 'New email address'
    input.type = 'email'
    input.placeholder = 'Enter your new email'
  } else if (field === 'password') {
    title.textContent = 'Change Password'
    label.textContent = 'New password'
    input.type = 'password'
    input.placeholder = 'At least 8 characters'
  }

  input.value = ''
  card.classList.add('visible')
  input.focus()
}

function closeEdit() {
  document.getElementById('editFormCard').classList.remove('visible')
  currentEditField = ''
}

async function saveEdit() {
  const input = document.getElementById('editFormInput')
  const value = input.value.trim()

  if (!value) {
    alert('Please enter a value before saving.')
    return
  }

  let error = null

  if (currentEditField === 'name') {
    const { error: err } = await supabaseClient.auth.updateUser({
      data: { full_name: value }
    })
    error = err
    if (!err) document.getElementById('displayName').textContent = value

  } else if (currentEditField === 'email') {
    const { error: err } = await supabaseClient.auth.updateUser({
      email: value
    })
    error = err
    if (!err) document.getElementById('displayEmail').textContent = value

  } else if (currentEditField === 'password') {
    if (value.length < 8) {
      alert('Password must be at least 8 characters.')
      return
    }
    const { error: err } = await supabaseClient.auth.updateUser({
      password: value
    })
    error = err
  }

  if (error) {
    showMessage('settingsMessage', error.message, 'error')
  } else {
    showMessage('settingsMessage', '✅ Updated successfully!', 'success')
    closeEdit()
  }
}


// ─────────────────────────────────────────────────
// SETTINGS PAGE — Save preferences
// ─────────────────────────────────────────────────

function savePreferences() {
  const speed = document.getElementById('voiceSpeed')
  const lang = document.getElementById('voiceLang')

  if (speed) localStorage.setItem('voiceSpeed', speed.value)
  if (lang) localStorage.setItem('voiceLang', lang.value)

  showMessage('settingsMessage', '✅ Preferences saved!', 'success')
}

// Load saved preferences when settings page opens
if (page === 'settings.html') {
  const savedSpeed = localStorage.getItem('voiceSpeed')
  const savedLang = localStorage.getItem('voiceLang')

  if (savedSpeed) {
    const speedEl = document.getElementById('voiceSpeed')
    if (speedEl) speedEl.value = savedSpeed
  }
  if (savedLang) {
    const langEl = document.getElementById('voiceLang')
    if (langEl) langEl.value = savedLang
  }
}


// ─────────────────────────────────────────────────
// SETTINGS PAGE — Delete account
// ─────────────────────────────────────────────────

function confirmDelete() {
  const confirmed = confirm(
    'Are you sure you want to delete your account?\nThis cannot be undone and all your playlists will be lost.'
  )
  if (confirmed) {
    // For now just log out — full delete needs a backend function
    supabaseClient.auth.signOut()
    window.location.href = 'signup.html'
  }
}


// ─────────────────────────────────────────────────
// PRICING PAGE — Billing toggle (Monthly / Yearly)
// ─────────────────────────────────────────────────

if (page === 'pricing.html') {
  let isYearly = false

  const toggle = document.getElementById('billingToggle')
  const monthlyLabel = document.getElementById('monthlyLabel')
  const yearlyLabel = document.getElementById('yearlyLabel')
  const proPrice = document.getElementById('proPrice')
  const studentPrice = document.getElementById('studentPrice')
  const proBtn = document.getElementById('proBtn')
  const studentBtn = document.getElementById('studentBtn')

  if (toggle) {
    toggle.addEventListener('click', () => {
      isYearly = !isYearly
      toggle.classList.toggle('on', isYearly)

      if (isYearly) {
        monthlyLabel.classList.remove('active')
        yearlyLabel.classList.add('active')
        proPrice.innerHTML = '$40 <span>/ year</span>'
        studentPrice.innerHTML = '$24 <span>/ year</span>'
        if (proBtn) proBtn.textContent = 'Get Pro — $40/year'
        if (studentBtn) studentBtn.textContent = 'Get Student Plan — $24/year'
      } else {
        monthlyLabel.classList.add('active')
        yearlyLabel.classList.remove('active')
        proPrice.innerHTML = '$5 <span>/ month</span>'
        studentPrice.innerHTML = '$3 <span>/ month</span>'
        if (proBtn) proBtn.textContent = 'Get Pro — $5/month'
        if (studentBtn) studentBtn.textContent = 'Get Student Plan — $3/month'
      }
    })
  }

  // FAQ toggle
  window.toggleFaq = function(btn) {
    const item = btn.parentElement
    item.classList.toggle('open')
  }
}


// ─────────────────────────────────────────────────
// DASHBOARD — Character count and clear button
// ─────────────────────────────────────────────────

if (page === 'dashboard.html') {
  const notesInput = document.getElementById('notesInput')
  const charCount = document.getElementById('charCount')
  const clearBtn = document.getElementById('clearBtn')
  const generateBtn = document.getElementById('generateBtn')

  if (notesInput) {
    notesInput.addEventListener('input', () => {
      const count = notesInput.value.length
      charCount.textContent = count + ' characters'
    })
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      notesInput.value = ''
      charCount.textContent = '0 characters'
      notesInput.focus()
    })
  }
}


// ─────────────────────────────────────────────────
// HELPER — Show message box (success or error)
// ─────────────────────────────────────────────────

function showMessage(elementId, message, type) {
  const el = document.getElementById(elementId)
  if (!el) return
  el.textContent = message
  el.className = 'auth-message ' + type
  el.style.display = 'block'

  // Auto hide after 5 seconds
  setTimeout(() => {
    el.style.display = 'none'
  }, 5000)
}
// ─────────────────────────────────────────────────
// FILE UPLOAD & TEXT EXTRACTION
// ─────────────────────────────────────────────────

// How many characters before we consider a file "large"
const LARGE_FILE_THRESHOLD = 3000

// Stores the full extracted text from the file
let fullExtractedText = ''

// Stores the text of the section the user selected
let selectedSectionText = ''

// Stores all detected sections
let detectedSections = []

// Total pages in PDF
let totalPdfPages = 0

// All extracted pages text (for custom range)
let allPagesText = []


// ── Switch between Paste and Upload tabs ──
window.switchInputTab = function(tab) {
  const pasteTab = document.getElementById('pasteTab')
  const uploadTab = document.getElementById('uploadTab')
  const pasteContent = document.getElementById('pasteContent')
  const uploadContent = document.getElementById('uploadContent')

  if (tab === 'paste') {
    pasteTab.classList.add('active')
    uploadTab.classList.remove('active')
    pasteContent.style.display = 'block'
    uploadContent.style.display = 'none'
  } else {
    uploadTab.classList.add('active')
    pasteTab.classList.remove('active')
    uploadContent.style.display = 'block'
    pasteContent.style.display = 'none'
  }
}


// ── Get the right icon for each file type ──
function getFileIcon(filename) {
  const ext = filename.split('.').pop().toLowerCase()
  if (ext === 'pdf') return '📕'
  if (ext === 'doc' || ext === 'docx') return '📘'
  if (ext === 'ppt' || ext === 'pptx') return '📙'
  if (ext === 'txt') return '📃'
  return '📄'
}


// ── Format file size nicely ──
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB'
}


// ── Handle file selected ──
function handleFile(file) {
  if (!file) return

  const ext = file.name.split('.').pop().toLowerCase()
  const allowed = ['pdf', 'txt', 'doc', 'docx', 'ppt', 'pptx']

  if (!allowed.includes(ext)) {
    alert('File type not supported. Please upload a PDF, Word, PowerPoint or TXT file.')
    return
  }

  // Show file preview card
  document.getElementById('fileIcon').textContent = getFileIcon(file.name)
  document.getElementById('fileName').textContent = file.name
  document.getElementById('fileSize').textContent = formatFileSize(file.size)
  document.getElementById('filePreview').classList.add('visible')

  // Reset previous results
  fullExtractedText = ''
  selectedSectionText = ''
  detectedSections = []
  allPagesText = []
  document.getElementById('sectionSelector').classList.remove('visible')
  document.getElementById('extractedPreview').classList.remove('visible')
  document.getElementById('selectedSection').classList.remove('visible')

  // Extract text based on file type
  if (ext === 'txt') {
    extractTxt(file)
  } else if (ext === 'pdf') {
    extractPdf(file)
  } else if (ext === 'docx') {
    extractDocx(file)
  } else {
    showExtractedPreview(
      'File uploaded! For best results with ' + ext.toUpperCase() +
      ' files, please copy and paste your text using the Paste Text tab.',
      0
    )
  }
}


// ── Extract from TXT file ──
function extractTxt(file) {
  showUploadProgress('Reading text file...')

  const reader = new FileReader()
  reader.onload = function(e) {
    const text = e.target.result
    fullExtractedText = text
    hideUploadProgress()
    showExtractedPreview(text, text.length)

    // If large — show section selector
    if (text.length > LARGE_FILE_THRESHOLD) {
      detectSectionsFromText(text)
    }
  }
  reader.readAsText(file)
}


// ── Extract from PDF using PDF.js ──
async function extractPdf(file) {
  showUploadProgress('Reading PDF — this may take a moment for large files...')

  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

    totalPdfPages = pdf.numPages
    allPagesText = []
    let fullText = ''

    // Update progress as each page loads
    for (let i = 1; i <= pdf.numPages; i++) {
      showUploadProgress(`Reading page ${i} of ${pdf.numPages}...`)
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      const pageText = content.items.map(item => item.str).join(' ')
      allPagesText.push(pageText)
      fullText += pageText + '\n'
    }

    fullExtractedText = fullText.trim()
    hideUploadProgress()
    showExtractedPreview(fullExtractedText, fullExtractedText.length)

    // If large — show section selector
    if (fullExtractedText.length > LARGE_FILE_THRESHOLD) {
      detectSectionsFromPdf(allPagesText, pdf.numPages)
    }

  } catch (err) {
    hideUploadProgress()
    showExtractedPreview(
      'Could not read this PDF. Try copying and pasting the text instead.', 0
    )
  }
}


// ── Extract from DOCX using Mammoth.js ──
async function extractDocx(file) {
  showUploadProgress('Reading Word document...')

  try {
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer })
    fullExtractedText = result.value.trim()
    hideUploadProgress()
    showExtractedPreview(fullExtractedText, fullExtractedText.length)

    // If large — show section selector
    if (fullExtractedText.length > LARGE_FILE_THRESHOLD) {
      detectSectionsFromText(fullExtractedText)
    }

  } catch (err) {
    hideUploadProgress()
    showExtractedPreview(
      'Could not read this Word file. Try copying and pasting the text instead.', 0
    )
  }
}


// ── Detect sections from plain text (TXT and DOCX) ──
// Looks for chapter headings like "Chapter 1", "UNIT 3", numbered headings etc
function detectSectionsFromText(text) {
  const lines = text.split('\n')
  const sections = []

  // Patterns that look like chapter/section headings
  const headingPatterns = [
    /^chapter\s+\d+/i,
    /^unit\s+\d+/i,
    /^section\s+\d+/i,
    /^part\s+\d+/i,
    /^lesson\s+\d+/i,
    /^topic\s+\d+/i,
    /^\d+\.\s+[A-Z]/,
    /^[A-Z][A-Z\s]{4,}$/
  ]

  let currentSection = null
  let currentContent = []
  let charCount = 0

  lines.forEach((line, index) => {
    const trimmed = line.trim()
    const isHeading = headingPatterns.some(p => p.test(trimmed)) && trimmed.length < 80

    if (isHeading && trimmed.length > 0) {
      // Save previous section
      if (currentSection && currentContent.length > 0) {
        const content = currentContent.join('\n')
        sections.push({
          title: currentSection,
          content: content,
          charCount: content.length,
          lineStart: charCount
        })
      }
      currentSection = trimmed
      currentContent = []
    } else if (trimmed.length > 0) {
      if (!currentSection) currentSection = 'Introduction'
      currentContent.push(trimmed)
    }

    charCount += line.length
  })

  // Save last section
  if (currentSection && currentContent.length > 0) {
    const content = currentContent.join('\n')
    sections.push({
      title: currentSection,
      content: content,
      charCount: content.length,
      lineStart: charCount
    })
  }

  // If no headings found — split into equal chunks
  if (sections.length <= 1) {
    splitIntoChunks(text)
    return
  }

  detectedSections = sections
  showSectionSelector(sections)
}


// ── Detect sections from PDF by page groups ──
function detectSectionsFromPdf(pages, totalPages) {
  const sections = []

  // Group pages into sections of 10 pages each
  const pagesPerSection = 10

  for (let i = 0; i < totalPages; i += pagesPerSection) {
    const from = i + 1
    const to = Math.min(i + pagesPerSection, totalPages)
    const content = pages.slice(i, i + pagesPerSection).join('\n')

    // Try to find a title in the first few words of this section
    const firstWords = content.trim().split(' ').slice(0, 6).join(' ')

    sections.push({
      title: `Pages ${from} – ${to}`,
      subtitle: firstWords.length > 0 ? '"' + firstWords + '..."' : '',
      content: content,
      charCount: content.length,
      pageFrom: from,
      pageTo: to
    })
  }

  detectedSections = sections
  showSectionSelector(sections)
}


// ── Split into equal chunks if no headings found ──
function splitIntoChunks(text) {
  const chunkSize = 3000
  const chunks = []

  for (let i = 0; i < text.length; i += chunkSize) {
    const chunk = text.slice(i, i + chunkSize)
    const partNum = Math.floor(i / chunkSize) + 1
    const totalParts = Math.ceil(text.length / chunkSize)
    chunks.push({
      title: `Part ${partNum} of ${totalParts}`,
      content: chunk,
      charCount: chunk.length
    })
  }

  detectedSections = chunks
  showSectionSelector(chunks)
}


// ── Show the section selector UI ──
function showSectionSelector(sections) {
  const selector = document.getElementById('sectionSelector')
  const list = document.getElementById('sectionsList')
  const totalEl = document.getElementById('totalSections')

  totalEl.textContent = sections.length + ' sections found'
  list.innerHTML = ''

  sections.forEach((section, index) => {
    const item = document.createElement('div')
    item.className = 'section-item'
    item.id = 'section-item-' + index

    const wordCount = section.content.split(' ').length
    const readTime = Math.ceil(wordCount / 200)

    item.innerHTML = `
      <div class="section-item-left">
        <div class="section-num">${index + 1}</div>
        <div class="section-item-info">
          <div class="section-item-title">${section.title}</div>
          <div class="section-item-meta">
            ~${wordCount.toLocaleString()} words · ${readTime} min read ·
            ${section.charCount.toLocaleString()} characters
          </div>
        </div>
      </div>
      <button class="section-select-btn" onclick="selectSection(${index})">
        Select
      </button>
    `

    list.appendChild(item)
  })

  selector.classList.add('visible')
}


// ── User selects a section ──
window.selectSection = function(index) {
  const section = detectedSections[index]
  selectedSectionText = section.content

  // Update all section items
  document.querySelectorAll('.section-item').forEach((item, i) => {
    item.classList.toggle('selected', i === index)
    item.querySelector('.section-select-btn').textContent = i === index ? '✓ Selected' : 'Select'
  })

  // Show selected preview
  const selectedEl = document.getElementById('selectedSection')
  document.getElementById('selectedSectionName').textContent = section.title
  document.getElementById('selectedSectionPreview').textContent =
    section.content.substring(0, 150) + '...'
  selectedEl.classList.add('visible')

  // Scroll to preview
  selectedEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}


// ── User selects a custom page range (PDF only) ──
window.selectCustomRange = function() {
  const from = parseInt(document.getElementById('pageFrom').value)
  const to = parseInt(document.getElementById('pageTo').value)

  if (!from || !to) {
    alert('Please enter both a start and end page number.')
    return
  }

  if (from > to) {
    alert('Start page must be less than end page.')
    return
  }

  if (allPagesText.length === 0) {
    alert('Custom page range only works with PDF files.')
    return
  }

  if (to > allPagesText.length) {
    alert(`This PDF only has ${allPagesText.length} pages.`)
    return
  }

  // Extract text from the selected page range
  const rangeText = allPagesText.slice(from - 1, to).join('\n')
  selectedSectionText = rangeText

  // Clear section selections
  document.querySelectorAll('.section-item').forEach(item => {
    item.classList.remove('selected')
    item.querySelector('.section-select-btn').textContent = 'Select'
  })

  // Show selected preview
  const selectedEl = document.getElementById('selectedSection')
  document.getElementById('selectedSectionName').textContent =
    `Pages ${from} to ${to}`
  document.getElementById('selectedSectionPreview').textContent =
    rangeText.substring(0, 150) + '...'
  selectedEl.classList.add('visible')
}


// ── Show loading spinner while reading file ──
function showUploadProgress(message) {
  let progress = document.getElementById('uploadProgress')

  if (!progress) {
    progress = document.createElement('div')
    progress.id = 'uploadProgress'
    progress.className = 'upload-progress'
    progress.innerHTML = `
      <p class="upload-progress-text" id="uploadProgressText"></p>
      <span class="upload-spinner">⏳</span>
    `
    document.getElementById('dropZone').after(progress)
  }

  document.getElementById('uploadProgressText').textContent = message
  progress.classList.add('visible')
}


// ── Hide loading spinner ──
function hideUploadProgress() {
  const progress = document.getElementById('uploadProgress')
  if (progress) progress.classList.remove('visible')
}


// ── Show the extracted text preview box ──
function showExtractedPreview(text, charCount) {
  const preview = document.getElementById('extractedPreview')
  const snippet = document.getElementById('extractedSnippet')
  const count = document.getElementById('extractedCount')

  snippet.textContent = text.substring(0, 120) + (text.length > 120 ? '...' : '')
  count.textContent = charCount > 0 ? charCount.toLocaleString() + ' characters extracted' : ''
  preview.classList.add('visible')
}


// ── Remove file and reset everything ──
if (document.getElementById('removeFileBtn')) {
  document.getElementById('removeFileBtn').addEventListener('click', () => {
    fullExtractedText = ''
    selectedSectionText = ''
    detectedSections = []
    allPagesText = []
    document.getElementById('fileInput').value = ''
    document.getElementById('filePreview').classList.remove('visible')
    document.getElementById('extractedPreview').classList.remove('visible')
    document.getElementById('sectionSelector').classList.remove('visible')
    document.getElementById('selectedSection').classList.remove('visible')
    document.getElementById('dropTitle').textContent = 'Drop your file here or click to browse'
  })
}


// ── Listen for file selected via click ──
if (document.getElementById('fileInput')) {
  document.getElementById('fileInput').addEventListener('change', (e) => {
    handleFile(e.target.files[0])
  })
}


// ── Drag and drop events ──
const dropZone = document.getElementById('dropZone')

if (dropZone) {
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault()
    dropZone.classList.add('dragging')
  })

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragging')
  })

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault()
    dropZone.classList.remove('dragging')
    handleFile(e.dataTransfer.files[0])
  })
}
// ─────────────────────────────────────────────────
// GENERATE POPUP — Format & Duration Settings
// ─────────────────────────────────────────────────

// Stores user choices from the popup
let selectedFormat = 'playlist'  // 'playlist' or 'long'
let maxMinutesPerVideo = 5       // for playlist
let customTotalMinutes = 0       // for long video


// ── Open popup when Generate button is clicked ──
if (document.getElementById('generateBtn')) {
  document.getElementById('generateBtn').addEventListener('click', () => {

    // Make sure there is content to process
    const pasteTab = document.getElementById('pasteTab')
    const isOnPasteTab = pasteTab && pasteTab.classList.contains('active')

    if (isOnPasteTab) {
      const text = document.getElementById('notesInput').value.trim()
      if (!text) {
        showMessage('errorBox', 'Please paste your notes before generating.', 'error')
        return
      }
    } else {
      // On upload tab
      if (!fullExtractedText) {
        showMessage('errorBox', 'Please upload a file before generating.', 'error')
        return
      }

      // If large file — make sure user selected a section
      if (fullExtractedText.length > LARGE_FILE_THRESHOLD && !selectedSectionText) {
        showMessage('errorBox', 'Please select a section from your file before generating.', 'error')
        return
      }
    }

    // Open the popup
    openPopup()
  })
}


// ── Open popup ──
function openPopup() {
  document.getElementById('popupOverlay').classList.add('visible')
  updateContentEstimate()
}


// ── Close popup ──
function closePopup() {
  document.getElementById('popupOverlay').classList.remove('visible')
}


// Close when clicking outside the card
document.getElementById('popupOverlay')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('popupOverlay')) {
    closePopup()
  }
})

// Close button
document.getElementById('popupClose')?.addEventListener('click', closePopup)


// ── Switch between Playlist and Long Video ──
window.selectFormat = function(format) {
  selectedFormat = format

  const optionPlaylist = document.getElementById('optionPlaylist')
  const optionLong = document.getElementById('optionLong')
  const playlistSettings = document.getElementById('playlistSettings')
  const longVideoSettings = document.getElementById('longVideoSettings')
  const radioPlaylist = document.getElementById('radioPlaylist')
  const radioLong = document.getElementById('radioLong')

  if (format === 'playlist') {
    optionPlaylist.classList.add('selected')
    optionLong.classList.remove('selected')
    radioPlaylist.textContent = '●'
    radioLong.textContent = ''
    playlistSettings.style.display = 'block'
    longVideoSettings.style.display = 'none'
  } else {
    optionLong.classList.add('selected')
    optionPlaylist.classList.remove('selected')
    radioLong.textContent = '●'
    radioPlaylist.textContent = ''
    longVideoSettings.style.display = 'block'
    playlistSettings.style.display = 'none'
  }

  updateContentEstimate()
}


// ── Increase or decrease minutes per video ──
window.changeMinutes = function(delta) {
  const display = document.getElementById('minutesValue')
  let current = parseInt(display.textContent)
  current = Math.min(15, Math.max(1, current + delta))
  display.textContent = current
  maxMinutesPerVideo = current
  updateContentEstimate()
}


// ── Show a smart estimate based on content length ──
function updateContentEstimate() {

  // Get the content we are working with
  const pasteTab = document.getElementById('pasteTab')
  const isOnPasteTab = pasteTab && pasteTab.classList.contains('active')
  let text = ''

  if (isOnPasteTab) {
    text = document.getElementById('notesInput')?.value.trim() || ''
  } else {
    text = selectedSectionText || fullExtractedText || ''
  }

  if (!text) return

  // Estimate based on words
  const wordCount = text.split(/\s+/).length
  const wordsPerMinute = 150  // average speaking speed

  if (selectedFormat === 'playlist') {
    const totalMinutes = Math.ceil(wordCount / wordsPerMinute)
    const videoCount = Math.ceil(totalMinutes / maxMinutesPerVideo)
    const hint = document.getElementById('customLengthHint')

    // Update the minutes selector label with an estimate
    const minutesLabel = document.querySelector('.minutes-label')
    if (minutesLabel) {
      minutesLabel.textContent = `min per video · ~${videoCount} video${videoCount !== 1 ? 's' : ''} estimated`
    }

  } else {
    // Long video — show hint based on what user typed
    const customInput = document.getElementById('customLength')
    const hint = document.getElementById('customLengthHint')

    if (customInput && hint) {
      customInput.addEventListener('input', () => {
        const mins = parseInt(customInput.value)
        if (mins > 0) {
          const totalWords = wordCount
          const targetWords = mins * wordsPerMinute
          if (targetWords < totalWords) {
            hint.textContent = `⚠ Your content has ~${totalWords.toLocaleString()} words. At ${mins} mins, some content may be summarised.`
          } else {
            hint.textContent = `✅ Great! Your content fits comfortably in ${mins} minutes.`
          }
        }
      })
    }
  }
}


// ── Confirm button — start generation ──
document.getElementById('popupConfirmBtn')?.addEventListener('click', () => {

  if (selectedFormat === 'long') {
    const mins = parseInt(document.getElementById('customLength').value)
    if (!mins || mins < 1) {
      alert('Please enter a valid video length in minutes.')
      return
    }
    customTotalMinutes = mins
  }

  // Close popup
  closePopup()

  // Start the generation process
  startGeneration()
})


// ── The actual generation function ──
function startGeneration() {

  // Get the content to process
  const pasteTab = document.getElementById('pasteTab')
  const isOnPasteTab = pasteTab && pasteTab.classList.contains('active')
  let contentText = ''

  if (isOnPasteTab) {
    contentText = document.getElementById('notesInput').value.trim()
  } else {
    contentText = selectedSectionText || fullExtractedText
  }

  // Show progress
  const progressSection = document.getElementById('progressSection')
  const progressFill = document.getElementById('progressFill')
  const progressTitle = document.getElementById('progressTitle')
  const progressSub = document.getElementById('progressSub')

  progressSection.classList.add('visible')
  document.getElementById('resultsSection').classList.remove('visible')

  // Progress steps
  const steps = [
    { pct: 20, text: '🔍 Reading your content...' },
    { pct: 45, text: '✍️ Writing video scripts...' },
    { pct: 70, text: selectedFormat === 'playlist'
        ? '🎬 Splitting into playlist videos...'
        : '📽️ Structuring your long video...'
    },
    { pct: 90, text: '🗣 Preparing voiceover scripts...' },
    { pct: 100, text: '✅ Almost ready...' }
  ]

  let stepIndex = 0

  const interval = setInterval(() => {
    if (stepIndex < steps.length) {
      const step = steps[stepIndex]
      progressFill.style.width = step.pct + '%'
      progressTitle.textContent = step.text
      stepIndex++
    } else {
      clearInterval(interval)

      // Show dummy results for now
      // This will be replaced with real Gemini AI in the next step
      setTimeout(() => {
        progressSection.classList.remove('visible')
        showDemoResults(contentText, selectedFormat, maxMinutesPerVideo, customTotalMinutes)
      }, 600)
    }
  }, 900)
}


// ── Show demo results (placeholder until Gemini is connected) ──
function showDemoResults(text, format, maxMins, totalMins) {
  const wordCount = text.split(/\s+/).length
  const wordsPerMinute = 150

  const resultsSection = document.getElementById('resultsSection')
  const playlist = document.getElementById('playlist')
  const badge = document.getElementById('resultsBadge')

  playlist.innerHTML = ''

  if (format === 'playlist') {
    const totalMinutes = Math.ceil(wordCount / wordsPerMinute)
    const videoCount = Math.max(2, Math.ceil(totalMinutes / maxMins))

    badge.textContent = videoCount + ' videos'

    // Update header
    document.querySelector('.results-header h2').textContent = '🎬 Your Video Playlist'

    for (let i = 1; i <= videoCount; i++) {
      const card = document.createElement('div')
      card.className = 'video-card'
      card.innerHTML = `
        <div class="video-number">${i}</div>
        <div class="video-body">
          <div class="video-title">Video ${i} — Topic ${i}</div>
          <ul class="video-summary">
            <li>Key concept from your notes will appear here</li>
            <li>Important point explained simply</li>
            <li>Summary of this section</li>
          </ul>
          <div class="video-actions">
            <button class="btn-play">▶ Play</button>
            <button class="btn-script">📄 View Script</button>
          </div>
          <div class="video-script">
            Script will appear here once Gemini AI is connected in the next step...
          </div>
        </div>
      `
      playlist.appendChild(card)

      // Animate cards in one by one
      setTimeout(() => card.classList.add('show'), i * 120)
    }

  } else {
    // Long video
    badge.textContent = `1 video · ${totalMins} mins`
    document.querySelector('.results-header h2').textContent = '📽️ Your Long Video'

    const card = document.createElement('div')
    card.className = 'video-card'
    card.innerHTML = `
      <div class="video-number">1</div>
      <div class="video-body">
        <div class="video-title">Full Video — ${totalMins} Minute Overview</div>
        <ul class="video-summary">
          <li>Complete walkthrough of all your content</li>
          <li>Structured from introduction to conclusion</li>
          <li>Paced to fit ${totalMins} minutes</li>
        </ul>
        <div class="video-actions">
          <button class="btn-play">▶ Play Full Video</button>
          <button class="btn-script">📄 View Script</button>
        </div>
        <div class="video-script">
          Full script will appear here once Gemini AI is connected...
        </div>
      </div>
    `
    playlist.appendChild(card)
    setTimeout(() => card.classList.add('show'), 100)
  }

  // Show results
  resultsSection.classList.add('visible')
  resultsSection.scrollIntoView({ behavior: 'smooth' })

  // Wire up script toggle buttons
  document.querySelectorAll('.btn-script').forEach(btn => {
    btn.addEventListener('click', () => {
      const script = btn.parentElement.nextElementSibling
      script.classList.toggle('visible')
      btn.textContent = script.classList.contains('visible') ? '📄 Hide Script' : '📄 View Script'
    })
  })
}
function initFileUpload() {
  if (!document.getElementById('fileInput')) return

  document.getElementById('fileInput').addEventListener('change', (e) => {
    handleFile(e.target.files[0])
  })

  const dz = document.getElementById('dropZone')
  if (dz) {
    dz.addEventListener('dragover', (e) => {
      e.preventDefault()
      dz.classList.add('dragging')
    })
    dz.addEventListener('dragleave', () => dz.classList.remove('dragging'))
    dz.addEventListener('drop', (e) => {
      e.preventDefault()
      dz.classList.remove('dragging')
      handleFile(e.dataTransfer.files[0])
    })
  }

  const removeBtn = document.getElementById('removeFileBtn')
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      fullExtractedText = ''
      selectedSectionText = ''
      detectedSections = []
      allPagesText = []
      document.getElementById('fileInput').value = ''
      document.getElementById('filePreview').classList.remove('visible')
      document.getElementById('extractedPreview').classList.remove('visible')
      document.getElementById('sectionSelector').classList.remove('visible')
      document.getElementById('selectedSection').classList.remove('visible')
    })
  }
}

function initPopup() {
  if (!document.getElementById('popupOverlay')) return

  document.getElementById('popupOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('popupOverlay')) closePopup()
  })

  document.getElementById('popupClose')?.addEventListener('click', closePopup)

  document.getElementById('popupConfirmBtn')?.addEventListener('click', () => {
    if (selectedFormat === 'long') {
      const mins = parseInt(document.getElementById('customLength').value)
      if (!mins || mins < 1) {
        alert('Please enter a valid video length in minutes.')
        return
      }
      customTotalMinutes = mins
    }
    closePopup()
    startGeneration()
  })

  document.getElementById('generateBtn')?.addEventListener('click', () => {
    const pasteTab = document.getElementById('pasteTab')
    const isOnPasteTab = pasteTab && pasteTab.classList.contains('active')

    if (isOnPasteTab) {
      const text = document.getElementById('notesInput').value.trim()
      if (!text) {
        showMessage('errorBox', 'Please paste your notes before generating.', 'error')
        return
      }
    } else {
      if (!fullExtractedText) {
        showMessage('errorBox', 'Please upload a file before generating.', 'error')
        return
      }
      if (fullExtractedText.length > LARGE_FILE_THRESHOLD && !selectedSectionText) {
        showMessage('errorBox', 'Please select a section from your file first.', 'error')
        return
      }
    }
    openPopup()
  })
}
// ─────────────────────────────────────────────────
// DATABASE FUNCTIONS
// ─────────────────────────────────────────────────


// ── Get current logged in user ──
async function getCurrentUser() {
  const { data: { session } } = await supabaseClient.auth.getSession()
  return session ? session.user : null
}


// ── Load user profile from database ──
async function loadProfile() {
  const user = await getCurrentUser()
  if (!user) return null

  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Error loading profile:', error)
    return null
  }

  return data
}


// ── Update sidebar with real user data ──
async function updateSidebar() {
  const profile = await loadProfile()
  if (!profile) return

  const sidebarPlan = document.getElementById('sidebarPlan')
  const sidebarUsage = document.getElementById('sidebarUsage')
  const upgradeLink = document.querySelector('.upgrade-link')

  if (sidebarPlan) {
    sidebarPlan.textContent = profile.plan === 'free'
      ? 'Free Plan'
      : profile.plan === 'pro'
      ? 'Pro Plan'
      : 'Student Plan'

    sidebarPlan.className = 'plan-badge ' + profile.plan
  }

  if (sidebarUsage) {
    if (profile.plan === 'free') {
      sidebarUsage.textContent = `${profile.playlists_used_this_month} of 3 playlists used`
    } else {
      sidebarUsage.textContent = 'Unlimited playlists'
    }
  }

  // Hide upgrade link if already on pro or student plan
  if (upgradeLink && profile.plan !== 'free') {
    upgradeLink.style.display = 'none'
  }
}


// ── Check if free user has hit their limit ──
async function checkPlanLimit() {
  const profile = await loadProfile()
  if (!profile) return false

  // Pro and student plans have no limit
  if (profile.plan !== 'free') return true

  // Check monthly reset
  const resetDate = new Date(profile.reset_date)
  const now = new Date()
  const oneMonth = 30 * 24 * 60 * 60 * 1000

  if (now - resetDate > oneMonth) {
    // Reset the counter
    await supabaseClient
      .from('profiles')
      .update({
        playlists_used_this_month: 0,
        reset_date: now.toISOString()
      })
      .eq('id', profile.id)
    return true
  }

  // Check if limit reached
  if (profile.playlists_used_this_month >= 3) {
    return false
  }

  return true
}


// ── Save a generated playlist to database ──
async function savePlaylistToDatabase(title, format, videos) {
  const user = await getCurrentUser()
  if (!user) return null

  // Check plan limit before saving
  const allowed = await checkPlanLimit()
  if (!allowed) {
    showUpgradePrompt()
    return null
  }

  // Create the playlist record
  const { data: playlist, error: playlistError } = await supabaseClient
    .from('playlists')
    .insert({
      user_id: user.id,
      title: title,
      format: format,
      total_videos: videos.length
    })
    .select()
    .single()

  if (playlistError) {
    console.error('Error saving playlist:', playlistError)
    return null
  }

  // Save each video
  const videoRecords = videos.map((video, index) => ({
    playlist_id: playlist.id,
    user_id: user.id,
    title: video.title,
    script: video.script,
    summary: video.summary,
    position: index,
    duration_mins: video.durationMins || 0
  }))

  const { error: videosError } = await supabaseClient
    .from('videos')
    .insert(videoRecords)

  if (videosError) {
    console.error('Error saving videos:', videosError)
    return null
  }

  // Increment playlists used count for free users
  const profile = await loadProfile()
  if (profile && profile.plan === 'free') {
    await supabaseClient
      .from('profiles')
      .update({
        playlists_used_this_month: profile.playlists_used_this_month + 1
      })
      .eq('id', user.id)
  }

  // Update sidebar
  updateSidebar()

  return playlist
}


// ── Load all playlists for current user ──
async function loadUserPlaylists() {
  const user = await getCurrentUser()
  if (!user) return []

  const { data, error } = await supabaseClient
    .from('playlists')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error loading playlists:', error)
    return []
  }

  return data
}


// ── Load videos inside a playlist ──
async function loadPlaylistVideos(playlistId) {
  const { data, error } = await supabaseClient
    .from('videos')
    .select('*')
    .eq('playlist_id', playlistId)
    .order('position', { ascending: true })

  if (error) {
    console.error('Error loading videos:', error)
    return []
  }

  return data
}


// ── Delete a playlist ──
async function deletePlaylist(playlistId) {
  const { error } = await supabaseClient
    .from('playlists')
    .delete()
    .eq('id', playlistId)

  if (error) {
    console.error('Error deleting playlist:', error)
    return false
  }

  return true
}


// ── Load settings from database ──
async function loadSettingsFromDatabase() {
  const profile = await loadProfile()
  if (!profile) return

  const speedEl = document.getElementById('voiceSpeed')
  const langEl = document.getElementById('voiceLang')
  const nameEl = document.getElementById('displayName')
  const emailEl = document.getElementById('displayEmail')
  const planEl = document.getElementById('currentPlan')
  const usedEl = document.getElementById('playlistsUsed')
  const resetEl = document.getElementById('resetDate')

  if (speedEl) speedEl.value = profile.voice_speed || 1
  if (langEl) langEl.value = profile.voice_lang || 'en-US'

  // Load user email from auth
  const user = await getCurrentUser()
  if (nameEl) nameEl.textContent = profile.full_name || 'Not set'
  if (emailEl) emailEl.textContent = user?.email || 'Not set'

  if (planEl) {
    planEl.textContent = profile.plan === 'free'
      ? 'Free'
      : profile.plan === 'pro'
      ? 'Pro'
      : 'Student'
    planEl.className = 'plan-badge ' + profile.plan
  }

  if (usedEl) {
    usedEl.textContent = profile.plan === 'free'
      ? `${profile.playlists_used_this_month} of 3`
      : 'Unlimited'
  }

  if (resetEl) {
    const reset = new Date(profile.reset_date)
    reset.setMonth(reset.getMonth() + 1)
    resetEl.textContent = reset.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
}


// ── Save preferences to database ──
window.savePreferences = async function() {
  const user = await getCurrentUser()
  if (!user) return

  const speed = document.getElementById('voiceSpeed')?.value
  const lang = document.getElementById('voiceLang')?.value

  const { error } = await supabaseClient
    .from('profiles')
    .update({
      voice_speed: parseFloat(speed),
      voice_lang: lang
    })
    .eq('id', user.id)

  if (error) {
    showMessage('settingsMessage', 'Could not save preferences.', 'error')
    return
  }

  // Also save to localStorage as backup
  localStorage.setItem('voiceSpeed', speed)
  localStorage.setItem('voiceLang', lang)

  showMessage('settingsMessage', '✅ Preferences saved!', 'success')
}


// ─────────────────────────────────────────────────
// MY PLAYLISTS PAGE
// ─────────────────────────────────────────────────

async function initPlaylistsPage() {
  const grid = document.getElementById('playlistsGrid')
  const emptyState = document.getElementById('emptyState')
  const searchInput = document.getElementById('searchInput')

  if (!grid) return

  // Show loading state
  grid.innerHTML = `
    <div style="color:var(--muted); font-size:14px; padding:20px;">
      Loading your playlists...
    </div>
  `

  // Load playlists from database
  const playlists = await loadUserPlaylists()

  // Show empty state if no playlists
  if (playlists.length === 0) {
    grid.innerHTML = ''
    if (emptyState) emptyState.classList.add('visible')
    return
  }

  // Hide empty state
  if (emptyState) emptyState.classList.remove('visible')

  // Render playlist cards
  renderPlaylistCards(playlists)

  // Search functionality
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase()
      const filtered = playlists.filter(p =>
        p.title.toLowerCase().includes(query)
      )
      renderPlaylistCards(filtered)

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div style="color:var(--muted); font-size:14px; padding:20px;">
            No playlists match your search.
          </div>
        `
      }
    })
  }
}


function renderPlaylistCards(playlists) {
  const grid = document.getElementById('playlistsGrid')
  if (!grid) return

  grid.innerHTML = ''

  playlists.forEach((playlist, index) => {
    const card = document.createElement('div')
    card.className = 'playlist-card'

    const date = new Date(playlist.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })

    const icon = playlist.format === 'long' ? '📽️' : '🎬'

    card.innerHTML = `
      <div class="playlist-card-icon">${icon}</div>
      <h4>${playlist.title}</h4>
      <div class="playlist-card-meta">
        <span>🎬 ${playlist.total_videos} video${playlist.total_videos !== 1 ? 's' : ''}</span>
        <span>📅 ${date}</span>
      </div>
      <div class="playlist-card-actions">
        <button
          class="btn-small filled"
          onclick="watchPlaylist('${playlist.id}')"
        >
          ▶ Watch
        </button>
        <button
          class="btn-small outline"
          onclick="confirmDeletePlaylist('${playlist.id}', this)"
        >
          🗑 Delete
        </button>
      </div>
    `

    grid.appendChild(card)

    // Animate in
    setTimeout(() => {
      card.style.opacity = '0'
      card.style.transform = 'translateY(10px)'
      card.style.transition = 'all 0.3s ease'
      setTimeout(() => {
        card.style.opacity = '1'
        card.style.transform = 'translateY(0)'
      }, index * 80)
    }, 0)
  })
}


// ── Watch a playlist ──
window.watchPlaylist = function(playlistId) {
  // Save playlist ID to localStorage then go to player
  localStorage.setItem('currentPlaylistId', playlistId)
  window.location.href = 'video-player.html'
}


// ── Delete playlist with confirmation ──
window.confirmDeletePlaylist = async function(playlistId, btn) {
  const confirmed = confirm(
    'Are you sure you want to delete this playlist?\nThis cannot be undone.'
  )
  if (!confirmed) return

  btn.textContent = 'Deleting...'
  btn.disabled = true

  const success = await deletePlaylist(playlistId)

  if (success) {
    // Reload the page to refresh the list
    window.location.reload()
  } else {
    btn.textContent = '🗑 Delete'
    btn.disabled = false
    alert('Could not delete playlist. Please try again.')
  }
}


// ─────────────────────────────────────────────────
// SAVE BUTTON ON DASHBOARD
// ─────────────────────────────────────────────────

// This runs after a playlist is generated
// It wires up the Save button to actually save to database
function initSaveButton(videos, format) {
  const saveBtn = document.getElementById('saveBtn')
  if (!saveBtn) return

  saveBtn.style.display = 'block'
  saveBtn.disabled = false
  saveBtn.textContent = '💾 Save Playlist to My Library'

  saveBtn.onclick = async () => {
    saveBtn.textContent = 'Saving...'
    saveBtn.disabled = true

    // Use first video title as playlist name
    const title = videos[0]?.title
      ? videos[0].title.split('—')[0].trim()
      : 'My Playlist ' + new Date().toLocaleDateString()

    const saved = await savePlaylistToDatabase(title, format, videos)

    if (saved) {
      saveBtn.textContent = '✅ Saved to My Library!'
      saveBtn.style.borderColor = 'var(--green)'
      saveBtn.style.color = 'var(--green)'
    } else {
      saveBtn.textContent = '💾 Save Playlist to My Library'
      saveBtn.disabled = false
    }
  }
}


// ─────────────────────────────────────────────────
// UPGRADE PROMPT — shown when free limit is hit
// ─────────────────────────────────────────────────

function showUpgradePrompt() {
  // Create overlay if it doesn't exist
  let overlay = document.getElementById('upgradeOverlay')

  if (!overlay) {
    overlay = document.createElement('div')
    overlay.id = 'upgradeOverlay'
    overlay.className = 'popup-overlay visible'
    overlay.innerHTML = `
      <div class="popup-card" style="max-width:440px; text-align:center;">
        <div style="font-size:48px; margin-bottom:16px;">🚀</div>
        <h3 style="font-family:'Syne',sans-serif; font-size:22px; font-weight:800; margin-bottom:12px;">
          You've used all 3 free playlists this month
        </h3>
        <p style="color:var(--muted); font-size:14px; line-height:1.7; margin-bottom:28px;">
          Upgrade to Pro for unlimited playlists, longer notes,
          and priority AI processing — at a student-friendly price.
        </p>
        <a href="pricing.html">
          <button class="popup-confirm-btn" style="margin-bottom:12px;">
            ⚡ Upgrade to Pro — $5/month
          </button>
        </a>
        <br/>
        <button
          style="background:none; border:none; color:var(--muted); font-size:13px; cursor:pointer; margin-top:8px;"
          onclick="document.getElementById('upgradeOverlay').remove()"
        >
          Maybe later
        </button>
      </div>
    `
    document.body.appendChild(overlay)
  }
}


// ─────────────────────────────────────────────────
// RUN PAGE SPECIFIC DATABASE FUNCTIONS
// ─────────────────────────────────────────────────

// Add this inside your DOMContentLoaded — 
// Find the line that says initPage() and add these after it:
//
//   if (page === 'playlists.html') initPlaylistsPage()
//   if (page === 'settings.html') loadSettingsFromDatabase()
//   if (protectedPages.includes(page)) updateSidebar()