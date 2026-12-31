import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

const app = createApp()
let server
let baseUrl

before(async () => {
  process.env.NODE_ENV = 'test'
  delete process.env.MONGODB_URI
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
})

describe('Library Full-Stack API & Auth', () => {
  let studentToken = ''
  let librarianToken = ''
  let createdBookId = ''

  it('POST /api/auth/signup hashes password and rejects invalid login with 401', async () => {
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Student',
        email: 'teststudent@college.edu',
        password: 'Password123',
        role: 'student',
      }),
    })
    assert.equal(signupRes.status, 201)
    const signupBody = await signupRes.json()
    assert.ok(signupBody.token)
    assert.equal(signupBody.user.role, 'student')
    assert.equal(signupBody.user.passwordHash, undefined)
    studentToken = signupBody.token

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'teststudent@college.edu',
        password: 'WrongPassword',
      }),
    })
    assert.equal(badLogin.status, 401)
  })

  it('POST /api/auth/login signs in seeded librarian and enforces RBAC on /api/books', async () => {
    const libLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'librarian@college.edu',
        password: 'Library@123',
      }),
    })
    assert.equal(libLogin.status, 200)
    const libBody = await libLogin.json()
    librarianToken = libBody.token
    assert.equal(libBody.user.role, 'librarian')

    const studentCreate = await fetch(`${baseUrl}/api/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Book',
        author: 'Student',
        isbn: '9781234567890',
        category: 'Test',
        publishedYear: 2024,
        totalCopies: 2,
      }),
    })
    assert.equal(studentCreate.status, 403)

    const libCreate = await fetch(`${baseUrl}/api/books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${librarianToken}`,
      },
      body: JSON.stringify({
        title: 'MongoDB in Action',
        author: 'Kyle Banker',
        isbn: '9781617291609',
        category: 'Databases',
        publishedYear: 2016,
        totalCopies: 3,
      }),
    })
    assert.equal(libCreate.status, 201)
    const created = await libCreate.json()
    createdBookId = created.data.id
  })

  it('Allows authenticated student to borrow and return a book', async () => {
    const issueRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ bookId: createdBookId }),
    })
    assert.equal(issueRes.status, 201)
    const issued = await issueRes.json()

    const returnRes = await fetch(
      `${baseUrl}/api/issues/${issued.data.id}/return`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${studentToken}` },
      },
    )
    assert.equal(returnRes.status, 200)
    const returned = await returnRes.json()
    assert.equal(returned.data.status, 'returned')

    const reserveRes = await fetch(
      `${baseUrl}/api/books/${createdBookId}/reserve`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      },
    )
    assert.equal(reserveRes.status, 201)

    const dupReserve = await fetch(
      `${baseUrl}/api/books/${createdBookId}/reserve`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      },
    )
    assert.equal(dupReserve.status, 409)
  })
})
