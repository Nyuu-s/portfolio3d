import React, { useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';

// Copy of node_modules/pdfjs-dist/build/pdf.worker.min.js. Create React App breaks the worker
// when it goes through webpack, so it is served from public/. Copy it again if react-pdf is updated.
pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL}/pdfjs/pdf.worker.${pdfjs.version}.min.js`;

const MAX_WIDTH = 595 // width of an A4 page in a PDF

function PdfViewer({file}) {
  const container = useRef()
  const [width, setWidth] = useState(MAX_WIDTH)

  // Shrink the page on small screens
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.min(MAX_WIDTH, Math.floor(entry.contentRect.width)))
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={container} className='w-full flex justify-center'>
      <Document file={file} renderMode='canvas'> <Page pageNumber={1} width={width}/> </Document>
    </div>
  )
}

export default PdfViewer
