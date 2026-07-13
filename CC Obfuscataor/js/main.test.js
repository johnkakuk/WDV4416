const {
    validateNumber,
    obfuscateNumber,
    handleSubmit
} = require('./main')

describe('validateNumber', () => {
    test('accepts digit-only card numbers from 12 to 16 digits', () => {
        expect(validateNumber('123456789012')).toBe(true)
        expect(validateNumber('1234567890123')).toBe(true)
        expect(validateNumber('12345678901234')).toBe(true)
        expect(validateNumber('123456789012345')).toBe(true)
        expect(validateNumber('1234567890123456')).toBe(true)
    })

    test('rejects numbers shorter than 12 or longer than 16 digits', () => {
        expect(validateNumber('12345678901')).toBe(false)
        expect(validateNumber('12345678901234567')).toBe(false)
    })

    test('rejects letters, spaces, punctuation, and non-string values', () => {
        expect(validateNumber('12345678901a')).toBe(false)
        expect(validateNumber('1234 5678 9012')).toBe(false)
        expect(validateNumber('1234-5678-9012')).toBe(false)
        expect(validateNumber(123456789012)).toBe(false)
        expect(validateNumber(null)).toBe(false)
    })
})

describe('obfuscateNumber', () => {
    test('masks every digit except the last four', () => {
        expect(obfuscateNumber('123456789012')).toBe('********9012')
        expect(obfuscateNumber('1234567890123456')).toBe('************3456')
    })
})

// AI assisted
describe('handleSubmit', () => {
    test('clears the original input value after submission', () => {
        const input = { value: '1234567890123456' }
        const output = { textContent: '' }

        global.document = {
            querySelector: jest.fn(selector => {
                if (selector === '.ccInput') return input
                if (selector === '.output') return output
                return null
            })
        }

        handleSubmit({ preventDefault: jest.fn() })

        expect(input.value).toBe('')

        delete global.document
    })
})
