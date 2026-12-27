import React from 'react'

// Shows `fallback` instead of its children when they crash.
// Without it, one error in the 3D scene (no WebGL, a model that fails to load)
// unmounts the whole app and leaves an empty page.
class ErrorBoundary extends React.Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
    this.props.onFail?.()
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}

export default ErrorBoundary
