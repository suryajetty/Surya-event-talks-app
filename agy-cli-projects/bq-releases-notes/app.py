import os
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, send_from_directory

app = Flask(__name__, static_folder='static', template_folder='templates')

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        xml_data = response.content
    except Exception as e:
        print(f"Error fetching RSS feed: {e}")
        # Return empty list if fetch fails
        return []

    try:
        root = ET.fromstring(xml_data)
        # Atom namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        # Find all <entry> tags
        for entry_elem in root.findall('atom:entry', ns):
            title_elem = entry_elem.find('atom:title', ns)
            date_str = title_elem.text.strip() if title_elem is not None else "Unknown Date"
            
            link_elem = entry_elem.find('atom:link[@rel="alternate"]', ns)
            if link_elem is None:
                link_elem = entry_elem.find('atom:link', ns)
            link_url = link_elem.attrib.get('href', '') if link_elem is not None else ''
            
            content_elem = entry_elem.find('atom:content', ns)
            if content_elem is None or content_elem.text is None:
                continue
                
            content_html = content_elem.text
            
            # Parse HTML content to split by h3 tags (types)
            soup = BeautifulSoup(content_html, 'html.parser')
            
            current_type = "Update"
            current_parts = []
            entry_notes = []
            
            # Walk through child elements to group content under their respective <h3> headers
            for child in soup.contents:
                if child.name == 'h3':
                    # Save preceding note
                    if current_parts:
                        html_str = "".join(str(c) for c in current_parts).strip()
                        text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
                        entry_notes.append({
                            'type': current_type,
                            'content': html_str,
                            'text': text_str
                        })
                        current_parts = []
                    current_type = child.get_text().strip()
                else:
                    current_parts.append(child)
                    
            # Save the final note block
            if current_parts:
                html_str = "".join(str(c) for c in current_parts).strip()
                text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
                entry_notes.append({
                    'type': current_type,
                    'content': html_str,
                    'text': text_str
                })
                
            # Add dates and links to the individual notes
            for idx, note in enumerate(entry_notes):
                entries.append({
                    'id': f"{date_str.replace(' ', '_')}_{idx}",
                    'date': date_str,
                    'type': note['type'],
                    'content': note['content'],
                    'text': note['text'],
                    'link': link_url
                })
                
        return entries
    except Exception as e:
        print(f"Error parsing XML feed: {e}")
        return []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    releases = parse_release_notes()
    return jsonify(releases)

if __name__ == '__main__':
    # Running Flask development server
    app.run(host='127.0.0.1', port=5000, debug=True)
