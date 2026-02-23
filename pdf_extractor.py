import sys
import json
import traceback

def main():
    # Force UTF-8 encoding for stdout to handle special characters
    sys.stdout.reconfigure(encoding='utf-8')

    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python pdf_extractor.py <pdf_path>"}))
        sys.exit(1)

    pdf_path = sys.argv[1]

    try:
        import pdfplumber
    except ImportError:
        print(json.dumps({"error": "pdfplumber module not found. Please run: pip install pdfplumber"}))
        sys.exit(0)

    try:
        full_text_layout = []
        full_text_plain = []
        all_tables = []
        page_count = 0
        
        with pdfplumber.open(pdf_path) as pdf:
            page_count = len(pdf.pages)
            for i, page in enumerate(pdf.pages):
                # Extract text WITH layout (preserves column alignment)
                text_layout = page.extract_text(layout=True)
                if text_layout:
                    full_text_layout.append(text_layout)

                # Extract text WITHOUT layout (simpler line-by-line, often cleaner)
                text_plain = page.extract_text(layout=False)
                if text_plain:
                    full_text_plain.append(text_plain)

                # Extract tables
                tables = page.extract_tables()
                if tables:
                    for table in tables:
                        clean_table = []
                        for row in table:
                            clean_row = [cell.strip() if cell else "" for cell in row]
                            if any(clean_row):
                                clean_table.append(clean_row)
                        if clean_table:
                            all_tables.append({"page": i+1, "data": clean_table})
        
        result = {
            "text": "\n".join(full_text_layout),
            "text_plain": "\n".join(full_text_plain),
            "tables": all_tables,
            "pages": page_count
        }
        print(json.dumps(result))
        
    except Exception as e:
        traceback.print_exc(file=sys.stderr)
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    main()
