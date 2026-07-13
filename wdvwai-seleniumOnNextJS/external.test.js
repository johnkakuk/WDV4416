const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');

require('chromedriver');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const PORT = process.env.PORT || '3000';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const TEST_EMAIL = 'student@example.com';

function isReachable(url) {
  return new Promise((resolve) => {
    const request = http.get(url, (response) => {
      response.resume();
      resolve(response.statusCode < 500);
    });

    request.on('error', () => resolve(false));
    request.setTimeout(1000, () => {
      request.destroy();
      resolve(false);
    });
  });
}

async function waitForApp(url, timeoutMs = 30000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    if (await isReachable(url)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Timed out waiting for ${url}`);
}

async function startAppIfNeeded() {
  if (await isReachable(BASE_URL)) return null;

  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const app = spawn(npmCommand, ['run', 'dev', '--', '-p', PORT], {
    cwd: __dirname,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  app.stdout.on('data', (data) => {
    output += data.toString();
  });
  app.stderr.on('data', (data) => {
    output += data.toString();
  });

  await new Promise((resolve, reject) => {
    const onExit = (code) => {
      reject(new Error(`Next dev server exited with ${code}\n${output}`));
    };

    app.once('exit', onExit);
    waitForApp(BASE_URL)
      .then(() => {
        app.off('exit', onExit);
        resolve();
      })
      .catch((error) => {
        app.off('exit', onExit);
        reject(new Error(`${error.message}\n${output}`));
      });
  });

  return app;
}

async function createDriver() {
  const options = new chrome.Options()
    .addArguments('--headless=new')
    .addArguments('--window-size=1280,720');

  return new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();
}

const tests = [
  {
    name: 'should open homepage',
    run: async (driver) => {
      await driver.get(BASE_URL);
      await driver.wait(until.titleIs('Home'), 5000);

      assert.equal(await driver.getTitle(), 'Home');
    },
  },
  {
    name: 'should open contact page',
    run: async (driver) => {
      await driver.get(`${BASE_URL}/contact`);
      await driver.wait(until.titleIs('Contact Us'), 5000);

      assert.equal(await driver.getTitle(), 'Contact Us');
    },
  },
  {
    name: 'should sign up for more info via email',
    run: async (driver) => {
      const expectedMessage = `More info coming to ${TEST_EMAIL}`;

      await driver.get(`${BASE_URL}/contact`);
      await driver.wait(until.titleIs('Contact Us'), 5000);

      const emailInput = await driver.wait(
        until.elementLocated(By.id('formInput')),
        5000
      );
      await driver.wait(until.elementIsVisible(emailInput), 5000);
      await driver.wait(until.elementIsEnabled(emailInput), 5000);
      await emailInput.sendKeys(TEST_EMAIL);

      const submitButton = await driver.findElement(By.id('formSubmit'));
      await driver.wait(until.elementIsEnabled(submitButton), 5000);
      await submitButton.click();
      await driver.wait(until.elementLocated(By.id('formMessage')), 5000);

      const message = await driver.findElement(By.id('formMessage')).getText();
      assert.equal(message, expectedMessage);
    },
  },
];

async function runTests() {
  const app = await startAppIfNeeded();
  const driver = await createDriver();

  try {
    for (const test of tests) {
      await test.run(driver);
      console.log(`PASS ${test.name}`);
    }
  } finally {
    await driver.quit();
    if (app) app.kill();
  }
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
