
import { useState } from 'react'
import './calculator.css'

function calculate(expression: string): number {
  const input = expression.replace(/\s/g, '')
  const tokens = input.match(/\d*\.?\d+|[()+\-*/%]/g) ?? []

  if (!input || tokens.join('') !== input) {
    throw new Error('Invalid expression')
  }

  let position = 0

  function expressionValue(): number {
    let value = term()

    while (tokens[position] === '+' || tokens[position] === '-') {
      const operator = tokens[position++]
      const next = term()

      value = operator === '+' ? value + next : value - next
    }

    return value
  }

  function term(): number {
    let value = factor()

    while (
      tokens[position] === '*' ||
      tokens[position] === '/'
    ) {
      const operator = tokens[position++]
      const next = factor()

      if (operator === '/' && next === 0) {
        throw new Error('Cannot divide by zero')
      }

      value = operator === '*' ? value * next : value / next
    }

    return value
  }

  function factor(): number {
    if (tokens[position] === '+') {
      position++
      return factor()
    }

    if (tokens[position] === '-') {
      position++
      return -factor()
    }

    let value: number

    if (tokens[position] === '(') {
      position++
      value = expressionValue()

      if (tokens[position] !== ')') {
        throw new Error('Missing parenthesis')
      }

      position++
    } else {
      const token = tokens[position++]

      if (!token || !/^\d*\.?\d+$/.test(token)) {
        throw new Error('Invalid number')
      }

      value = Number(token)
    }

    while (tokens[position] === '%') {
      position++
      value /= 100
    }

    return value
  }

  const result = expressionValue()

  if (position !== tokens.length || !Number.isFinite(result)) {
    throw new Error('Invalid calculation')
  }

  return result
}

export default function CalculatorPage() {
  const [expression, setExpression] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [justCalculated, setJustCalculated] = useState(false)

  function press(value: string) {
    setCopied(false)

    if (value === 'AC') {
      setExpression('')
      setResult('')
      setJustCalculated(false)
      return
    }

    if (value === 'DEL') {
      setExpression(previous => previous.slice(0, -1))
      setResult('')
      setJustCalculated(false)
      return
    }

    if (value === '=') {
      try {
        const answer = calculate(expression)
        const formatted = Number(answer.toPrecision(12)).toString()

        setResult(formatted)
        setJustCalculated(true)
      } catch {
        setResult('Error')
        setJustCalculated(true)
      }

      return
    }

    const isOperator = ['+', '-', '*', '/', '%'].includes(value)

    if (justCalculated) {
      if (isOperator && result !== 'Error') {
        setExpression(result + value)
      } else {
        setExpression(value === '.' ? '0.' : value)
      }

      setResult('')
      setJustCalculated(false)
      return
    }

    setExpression(previous => {
      if (value === '.' && /(?:^|[+\-*/(])\d*\.\d*$/.test(previous)) {
        return previous
      }

      if (isOperator && /[+\-*/]$/.test(previous)) {
        return previous.slice(0, -1) + value
      }

      return previous + value
    })

    setResult('')
  }

  async function copyResult() {
    if (!result || result === 'Error') return

    try {
      await navigator.clipboard.writeText(result)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const keys = [
    { label: 'AC', type: 'special' },
    { label: 'DEL', type: 'special' },
    { label: '(', type: 'special' },
    { label: ')', type: 'special' },
    { label: '7', type: 'number' },
    { label: '8', type: 'number' },
    { label: '9', type: 'number' },
    { label: '/', type: 'operator' },
    { label: '4', type: 'number' },
    { label: '5', type: 'number' },
    { label: '6', type: 'number' },
    { label: '*', type: 'operator' },
    { label: '1', type: 'number' },
    { label: '2', type: 'number' },
    { label: '3', type: 'number' },
    { label: '-', type: 'operator' },
    { label: '%', type: 'operator' },
    { label: '0', type: 'number' },
    { label: '.', type: 'number' },
    { label: '+', type: 'operator' },
  ]

  return (
    <div className="calculator-page">
      <div className="calculator-header">
        <span>STUDYFLOW TOOL</span>
        <h1>Calculator</h1>
        <p>A simple calculator for your daily needs.</p>
      </div>

      <div className="calculator-container">
        <div className="calculator-display">
          <div className="calculator-expression">
            {expression || '0'}
          </div>

          <div className="calculator-result">
            {result || '0'}
          </div>
        </div>

        <div className="calculator-keys">
          {keys.map(key => (
            <button
              key={key.label}
              className={`calculator-key ${key.type}`}
              onClick={() => press(key.label)}
            >
              {key.label}
            </button>
          ))}

          <button
            className="calculator-key equals"
            onClick={() => press('=')}
          >
            =
          </button>
        </div>

        <button
          className="calculator-copy"
          onClick={copyResult}
          disabled={!result || result === 'Error'}
        >
          {copied ? 'Copied!' : 'Copy Result'}
        </button>
      </div>
    </div>
  )
}
