const validateNumber = (input) => {
    if (typeof input !== 'string') return false
    return /^\d{12,16}$/.test(input)
}

const obfuscateNumber = (input) => {
    const visibleDigits = input.slice(-4)
    const hiddenDigits = '*'.repeat(input.length - 4)
    return `${hiddenDigits}${visibleDigits}`
}

const handleSubmit = e => {
    e.preventDefault()

    const inputElement = document.querySelector('.ccInput')
    const input = inputElement.value.trim()
    const output = document.querySelector('.output')

    if (validateNumber(input)) {
        output.textContent = `Your number: ${obfuscateNumber(input)}`
    } else {
        output.textContent = `Invalid CC number`
    }

    inputElement.value = ''
}

(() => {
    if (typeof document !== 'undefined') {
        document.querySelector('.mainForm').addEventListener('submit', handleSubmit)
    }
})()

if (typeof module !== 'undefined') {
    module.exports = {
        validateNumber,
        obfuscateNumber,
        handleSubmit
    }
}
