# Website Dashboard

A powerful, user-friendly dashboard for editing the E-Consultation website content without needing to edit HTML code directly.

## Features

- **Visual Content Editor**: Edit website sections through an intuitive interface
- **Image Upload**: Upload and preview images for different sections
- **Real-time Updates**: Changes are applied immediately to the website
- **Section Management**: Edit different parts of the website:
  - Hero/Banner Section
  - Statistics Section
  - About Us Section
  - How it Works Section
  - Best Doctors Section
  - Client Testimonials Section

## Files Structure

```
act2-main/
├── dashboard.html          # Main dashboard interface
├── dashboard.css          # Dashboard styling
├── dashboard.js           # Dashboard functionality
├── update-content.php     # Server-side content updater
├── index.html            # Original website
├── styles.css            # Website styles
├── script.js             # Website scripts
└── images/               # Website images
```

## How to Use

### 1. Setup
1. Ensure you have a web server running (Apache, Nginx, or local development server)
2. Place all files in your web server directory
3. Make sure PHP is enabled on your server

### 2. Access the Dashboard
1. Open your web browser
2. Navigate to `http://your-domain/dashboard.html`
3. You'll see the dashboard interface with a blue sidebar navigation

### 3. Edit Content

#### Hero/Banner Section
- Click "Hero" in the sidebar
- Upload a new banner image by clicking on the image placeholder
- Edit the main title, subtitle, and button text
- Click "Update" to apply changes

#### Statistics Section
- Click "Stats" in the sidebar
- Edit the section title and subtitle
- Update the four statistics values and labels
- Click "Update" to apply changes

#### About Us Section
- Click "About Us" in the sidebar
- Edit the section title and description paragraphs
- Upload a new about image
- Click "Update" to apply changes

#### How it Works Section
- Click "How it Works" in the sidebar
- Edit the section title
- Update the four steps with titles and descriptions
- Click "Update" to apply changes

#### Best Doctors Section
- Click "Best Doctors" in the sidebar
- Edit the section title and subtitle
- Update doctor information (names, specialties, descriptions)
- Click "Update" to apply changes

#### Client Testimonials Section
- Click "What Clients Say" in the sidebar
- Edit the section title
- Update testimonial content, titles, and author names
- Click "Update" to apply changes

### 4. Preview Changes
- Click the "Preview Changes" button to open the updated website in a new tab
- This allows you to see how your changes look on the actual website

## Technical Details

### Dashboard Components

1. **HTML Structure** (`dashboard.html`)
   - Responsive sidebar navigation
   - Section-specific editing forms
   - File upload interfaces
   - Update buttons and controls

2. **CSS Styling** (`dashboard.css`)
   - Modern, professional design
   - Blue gradient sidebar matching the design mockup
   - Responsive layout for different screen sizes
   - Form styling and animations

3. **JavaScript Functionality** (`dashboard.js`)
   - Section switching and navigation
   - File upload handling with preview
   - Form data collection and validation
   - API calls to update content
   - Success/error message display

4. **PHP Backend** (`update-content.php`)
   - Handles POST requests from the dashboard
   - Updates the actual HTML file content
   - Creates automatic backups before changes
   - Returns JSON responses for success/error states

### Security Features

- Input sanitization and validation
- File type restrictions for image uploads
- Automatic backup creation before updates
- Error handling and user feedback

### Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Responsive design for desktop and tablet use
- JavaScript ES6+ features used

## Troubleshooting

### Common Issues

1. **Updates not working**
   - Check that PHP is enabled on your server
   - Ensure file permissions allow writing to the HTML file
   - Check browser console for JavaScript errors

2. **Images not uploading**
   - Verify file size is under 5MB
   - Ensure image format is supported (JPEG, PNG, GIF, WebP)
   - Check server upload limits

3. **Dashboard not loading**
   - Ensure all CSS and JavaScript files are in the correct location
   - Check browser console for missing file errors
   - Verify web server is running

### File Permissions

Make sure the following files/directories have write permissions:
- `index.html` (for content updates)
- `backups/` directory (for automatic backups)
- `images/` directory (for image uploads)

## Backup and Recovery

- Automatic backups are created in the `backups/` directory before each update
- Backups are named with timestamps: `index_YYYY-MM-DD_HH-MM-SS.html`
- To restore a backup, simply copy it over the current `index.html` file

## Customization

The dashboard can be extended to include:
- Additional website sections
- More complex form fields
- Image editing capabilities
- Multi-language support
- User authentication
- Version control integration

## Support

For technical support or feature requests, please refer to the development team or check the project documentation.
