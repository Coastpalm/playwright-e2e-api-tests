# SauceDemo Login Page Test Plan

## Application Overview

Scope: login page only of https://www.saucedemo.com (logout only to verify return to login). All scenarios assume a fresh browser context (no cookies/storage) starting at the login page. Verified on the live site on 2026-12-10.

No formal requirements available. Scenarios are derived from observed site behaviour and common login risks (validation, authentication errors, session security, unsafe input).

Locators (verified; prefer data-test):
- username input: getByTestId('username') ([data-test="username"], id user-name, type text, placeholder "Username")
- password input: getByTestId('password') (type password, placeholder "Password")
- login button: getByTestId('login-button') (input type=submit, value "Login"; also getByRole('button',{name:'Login'}))
- error banner: getByTestId('error') (h3)
- error dismiss button: getByTestId('error-button') (aria-label "Dismiss error")
- field error icons: svg.error_icon inside each input container (2 when error shown, 0 after dismiss) - accepted exception to the data-test rule (no data-test attribute exists in the site); fields get class "error" on error
- credentials hint panel: getByTestId('login-credentials'), getByTestId('login-password'); logo text "Swag Labs"
- post-login: getByTestId('title') = "Products"; menu: getByRole('button',{name:'Open Menu'}); logout: getByTestId('logout-sidebar-link')
Note: Playwright default testIdAttribute is data-testid, so playwright.config must set use.testIdAttribute = 'data-test'.

Suggested LoginPage (pages/LoginPage.ts) readonly fields: usernameInput, passwordInput, loginButton, errorMessage, errorDismissButton, usernameErrorIcon/passwordErrorIcon (locator 'svg.error_icon' scoped via the input's parent - single-class CSS, no chains), credentialsPanel. Methods: goto(), login(user, pass), submitWithEnter().

Suggested test data (test-data/users.ts, test-data/messages.ts):
- users: standard_user, locked_out_user, problem_user, performance_glitch_user, error_user, visual_user; shared password secret_sauce; invalid username (e.g. invalid_user); invalid password (e.g. wrong_password)
- error messages (exact, observed):
  USERNAME_REQUIRED = "Epic sadface: Username is required"
  PASSWORD_REQUIRED = "Epic sadface: Password is required"
  INVALID_CREDENTIALS = "Epic sadface: Username and password do not match any user in this service"
  LOCKED_OUT = "Epic sadface: Sorry, this user has been locked out."
  NOT_LOGGED_IN = "Epic sadface: You can only access '/inventory.html' when you are logged in."

Observed behaviours / surprises:
- Empty username AND empty password shows "Username is required" (username checked first); empty username with valid password shows the same.
- Wrong-username and wrong-password give the identical generic message (no user enumeration).
- Username and password are case sensitive; leading/trailing whitespace is NOT trimmed (login fails, generic message), including trailing space on password.
- Error banner dismiss (X) removes the banner and the red field error state/both icons; both fields get the error class/icons for every error type.
- Opening /inventory.html without login, and browser Back after logout, now redirect to / and show the NOT_LOGGED_IN error (observed on 2026-12-13; earlier runs kept the /inventory.html URL). Tests 1.16 and 1.17 intentionally check the error and hidden products, not the URL.
- After logout, browser Back to /inventory.html shows the login page with the NOT_LOGGED_IN error (session cleared).
- All 5 non-locked users reach /inventory.html with credentials only; problem/performance_glitch/error/visual users differ only after login (out of scope; performance_glitch_user may be slower, so rely on web-first assertion auto-wait, no waitForTimeout).
- Console shows 1 error entry on the site during the run (not investigated; possibly 401 from a third-party/analytics call, or the direct-navigation case).
- Logging in does not preserve typed username after logout (field is empty).
- Username and password inputs have no maxlength attribute (checked manually in DevTools), so there are no length boundaries to test; 1.18.2 checks that very long input does not break the page.

## Test Scenarios

### 1. Login Page

**Seed:** `tests/seed.spec.ts`

#### 1.1. should log in and land on inventory page when valid standard_user credentials are submitted @smoke @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Open the login page at / ; use users.standard (standard_user / secret_sauce) from test-data
    - expect: Username, password fields and Login button are visible; no error banner
  2. Fill username and password, click Login
    - expect: URL is /inventory.html
    - expect: getByTestId('title') has text 'Products'
    - expect: No error banner

#### 1.2. should log in successfully when each other accepted user is used (problem, performance_glitch, error, visual) @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Parameterised over problem_user, performance_glitch_user, error_user, visual_user with secret_sauce; log in via UI
    - expect: URL is /inventory.html and title is 'Products' (web-first assertions with auto-wait; performance_glitch_user may be slow)

#### 1.3. should log in when Enter key is pressed in the password field @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Fill valid standard_user credentials and press Enter in the password field instead of clicking Login
    - expect: URL is /inventory.html and title 'Products'

#### 1.4. should return to login page with empty fields when user logs out @smoke @ui

**File:** `tests/ui/session.spec.ts`

**Steps:**
  1. Log in as standard_user, click Open Menu, click Logout (getByTestId('logout-sidebar-link'))
    - expect: URL is base URL /
    - expect: Login button visible; username and password inputs are empty

#### 1.5. should show login form with masked password and credentials hint when page loads @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Open /
    - expect: Title 'Swag Labs'; username/password/login button visible
    - expect: Password input type attribute is 'password'
    - expect: Accepted usernames and password hint panel is visible
    - expect: No error banner present

#### 1.6. should show username required error when both fields are empty @smoke @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Click Login with both fields empty
    - expect: Error banner text equals USERNAME_REQUIRED
    - expect: URL stays /
    - expect: Both fields show red error state/icons

#### 1.7. should show username required error when username is empty and password is filled @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Fill only password (secret_sauce), click Login
    - expect: Error banner text equals USERNAME_REQUIRED
    - expect: User stays on login page

#### 1.8. should show password required error when password is empty and username is filled @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Fill only username standard_user, click Login
    - expect: Error banner text equals PASSWORD_REQUIRED
    - expect: User stays on login page

#### 1.9. should show invalid credentials error when username does not exist @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Enter invalid_user with secret_sauce, click Login
    - expect: Error banner text equals INVALID_CREDENTIALS
    - expect: URL stays /

#### 1.10. should show invalid credentials error when password is wrong @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Enter standard_user with wrong_password, click Login
    - expect: Error banner text equals INVALID_CREDENTIALS
    - expect: URL stays /

#### 1.11. should show locked out error when locked_out_user logs in @smoke @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Enter locked_out_user with secret_sauce, click Login
    - expect: Error banner text equals LOCKED_OUT
    - expect: URL stays / and inventory is not shown

#### 1.12. should reject login when username or password has different letter case @regression @ui

**File:** `tests/ui/login.spec.ts`

**Test cases (one input = one test):**

##### 1.12.1. should reject login when username is all uppercase @regression @ui

**Steps:**
  1. Enter STANDARD_USER with secret_sauce, click Login
    - expect: Error banner equals INVALID_CREDENTIALS
    - expect: User stays on login page

##### 1.12.2. should reject login when username is in mixed case @regression @ui

**Steps:**
  1. Enter Standard_User with secret_sauce, click Login
    - expect: Error banner equals INVALID_CREDENTIALS
    - expect: User stays on login page

##### 1.12.3. should reject login when password is all uppercase @regression @ui

**Steps:**
  1. Enter standard_user with SECRET_SAUCE, click Login
    - expect: Error banner equals INVALID_CREDENTIALS
    - expect: User stays on login page

#### 1.13. should reject login when username or password has leading or trailing whitespace @regression @ui

**File:** `tests/ui/login.spec.ts`

**Test cases (one input = one test):**

##### 1.13.1. should reject login when username has leading whitespace @regression @ui

**Steps:**
  1. Enter ' standard_user' with 'secret_sauce', click Login
    - expect: Error banner equals INVALID_CREDENTIALS (whitespace not trimmed)
    - expect: User stays on login page

##### 1.13.2. should reject login when username has trailing whitespace @regression @ui

**Steps:**
  1. Enter 'standard_user ' with 'secret_sauce', click Login
    - expect: Error banner equals INVALID_CREDENTIALS (whitespace not trimmed)
    - expect: User stays on login page

##### 1.13.3. should reject login when password has trailing whitespace @regression @ui

**Steps:**
  1. Enter 'standard_user' with 'secret_sauce ', click Login
    - expect: Error banner equals INVALID_CREDENTIALS (whitespace not trimmed)
    - expect: User stays on login page

#### 1.14. should hide error banner and field error icons when dismiss button is clicked @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Click Login with empty fields to trigger error
    - expect: Error banner visible; 2 field error icons visible; fields have error styling
  2. Click getByTestId('error-button')
    - expect: Error banner not present; error icons gone; fields no longer in error state; inputs still usable

#### 1.15. should clear previous error and log in when valid credentials are entered after a failed attempt @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Submit wrong password to get error, then correct password and click Login
    - expect: User reaches /inventory.html and title 'Products'

#### 1.16. should show not logged in error when /inventory.html is opened without login @smoke @ui

**File:** `tests/ui/session.spec.ts`

**Steps:**
  1. In a fresh context navigate directly to /inventory.html
    - expect: Login form is displayed with error banner equal to NOT_LOGGED_IN
    - expect: Product list is not shown

#### 1.17. should block access to inventory when browser Back is used after logout @regression @ui

**File:** `tests/ui/session.spec.ts`

**Steps:**
  1. Log in as standard_user, log out, press browser Back
    - expect: Login form with NOT_LOGGED_IN error shown; products not visible

#### 1.18. should not execute or break the page when special characters or very long input are submitted @regression @ui

**File:** `tests/ui/login.spec.ts`

**Test cases (one input = one test):**

##### 1.18.1. should reject login without executing script when username contains an HTML script tag @regression @ui

**Steps:**
  1. Submit username '<script>alert(1)</script>' with any password
    - expect: Error banner equals INVALID_CREDENTIALS; no dialog fired; no login; page remains functional

##### 1.18.2. should reject login when username is a 500-character string @regression @ui

**Steps:**
  1. Submit a 500-char string as username with any password
    - expect: Error banner equals INVALID_CREDENTIALS; no dialog fired; no login; page remains functional

##### 1.18.3. should reject login when username contains an SQL-like string @regression @ui

**Steps:**
  1. Submit username "' OR 1=1 --" with any password
    - expect: Error banner equals INVALID_CREDENTIALS; no dialog fired; no login; page remains functional

#### 1.19. should stay logged in when the inventory page is reloaded @regression @ui

**File:** `tests/ui/session.spec.ts`

**Steps:**
  1. Log in as standard_user
    - expect: URL is /inventory.html and title is 'Products'
  2. Reload the page
    - expect: URL is still /inventory.html and title is 'Products'
    - expect: Product list is visible
    - expect: Login form and error banner are not shown

#### 1.20. should move focus from username to password to login button when Tab is pressed @regression @ui

**File:** `tests/ui/login.spec.ts`

**Steps:**
  1. Open / and click the username input
    - expect: Username input is focused
  2. Press Tab
    - expect: Password input is focused
  3. Press Tab again
    - expect: Login button is focused
