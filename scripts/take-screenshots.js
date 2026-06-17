const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

const scenarios = [
  {
    role: 'public',
    routes: [
      { name: 'landing-page', path: '/' },
      { name: 'login', path: '/login' },
      { name: 'register', path: '/register' },
      { name: 'forgot-password', path: '/forgot-password' },
      { name: 'reset-password', path: '/reset-password' }
    ]
  },
  {
    role: 'student',
    credentials: { email: 'student@demo.com', password: 'demo1234' },
    routes: [
      { name: 'student-dashboard', path: '/student' },
      { name: 'student-applications', path: '/student/applications' },
      { name: 'student-interviews', path: '/student/interviews' },
      { name: 'student-jobs', path: '/student/jobs' },
      { name: 'student-profile', path: '/student/profile' }
    ]
  },
  {
    role: 'admin',
    credentials: { email: 'admin@demo.com', password: 'admin1234' },
    routes: [
      { name: 'admin-dashboard', path: '/admin' },
      { name: 'admin-analytics', path: '/admin/analytics' },
      { name: 'admin-applications', path: '/admin/applications' },
      { name: 'admin-companies', path: '/admin/companies' },
      { name: 'admin-interviews', path: '/admin/interviews' },
      { name: 'admin-students', path: '/admin/students' }
    ]
  },
  {
    role: 'company',
    credentials: { email: 'company@demo.com', password: 'demo1234' },
    routes: [
      { name: 'company-dashboard', path: '/company' },
      { name: 'company-applicants', path: '/company/applicants' },
      { name: 'company-interviews', path: '/company/interviews' },
      { name: 'company-jobs', path: '/company/jobs' }
    ]
  }
];

async function takeScreenshots() {
  console.log('Starting screenshot script for EVERY page...');
  
  const screenshotsDir = path.join(__dirname, '..', 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir);
  }

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  for (const scenario of scenarios) {
    console.log(`\n--- Processing Scenario: ${scenario.role} ---`);

    if (scenario.credentials) {
      console.log(`Logging in as ${scenario.role}...`);
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      
      try {
        await page.evaluate((role) => {
          const buttons = Array.from(document.querySelectorAll('button[role="tab"]'));
          const btn = buttons.find(b => b.textContent.toLowerCase() === role);
          if(btn) btn.click();
        }, scenario.role);
        await new Promise(r => setTimeout(r, 500));
      } catch(e) { console.log('Could not click tab'); }

      await page.type('#login-email', scenario.credentials.email);
      await page.type('#login-password', scenario.credentials.password);
      
      await page.click('#login-submit-btn');
      await new Promise(r => setTimeout(r, 3000)); 
      console.log(`✅ Logged in successfully`);
    }

    for (const route of scenario.routes) {
      const url = `${BASE_URL}${route.path}`;
      console.log(`Navigating to ${url}...`);
      
      try {
        await page.goto(url, { waitUntil: 'networkidle2' });
        await new Promise(r => setTimeout(r, 1000));
        
        const savePath = path.join(screenshotsDir, `${route.name}.png`);
        await page.screenshot({ path: savePath, fullPage: true });
        
        console.log(`📸 Saved screenshot to ${savePath}`);
      } catch (error) {
        console.error(`❌ Failed to screenshot ${url}:`, error.message);
      }
    }

    if (scenario.credentials) {
      console.log('Logging out to prepare for next scenario...');
      const client = await page.target().createCDPSession();
      await client.send('Network.clearBrowserCookies');
      await page.evaluate(() => localStorage.clear());
    }
  }

  await browser.close();
  console.log('\n✅ All screenshots captured! Check the /screenshots folder.');
}

takeScreenshots();
