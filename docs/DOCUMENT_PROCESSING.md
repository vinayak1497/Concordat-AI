# Document processing

```mermaid
flowchart LR
 A[Upload] --> B[Check signature, size and hash]
 B --> C[Private object and transactional job]
 C --> D{Document type}
 D -->|Digital PDF| E[Embedded page text]
 D -->|Scan| F[Budgeted Azure or local OCR]
 D -->|Structured| G[Format adapter]
 E --> H[Normalize with evidence]
 F --> H
 G --> H
 H --> I[Identify and validate]
 H --> J[Extraction review]
```

PDFs prefer text extraction. An unreadable page triggers OCR. Local rendering is page-wise with bounded scale, page count, pixel count and Tesseract timeouts. PNG and JPEG use the same OCR route. Cloud quota and availability are checked before fallback. Each job records its provider or review reason.

EML/MSG attachments become separate jobs linked to their archived container. Emails without attachments use their text body. CSV and Excel confirmations accept one row, while internal imports accept up to 2,000 rows atomically and identify the failing row. JSON supports canonical fields or message arrays. Plain narrative support combines labelled fields, currency/amount patterns and instrument recognition. Indicative, cancelled or unresolved text is routed to review.

MT300 supports the documented booking-party-B fixture. Only the narrow XML field vocabulary in the adapter is implemented. Dates accept ISO, compact SWIFT and explicit English month formats. Unsupported fields or missing mandatory terms require review. Raw documents, original normalized values, field evidence and proposed revisions are available independently.

