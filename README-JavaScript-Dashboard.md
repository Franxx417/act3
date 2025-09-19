# Pure JavaScript Website Dashboard

A client-side only dashboard for editing your static website content using only HTML, CSS, and JavaScript. No server-side code required!

## 🚀 Quick Start

1. **Open the Dashboard**: Open `dashboard-js.html` in your web browser
2. **Edit Content**: Use the blue sidebar to navigate between sections and edit content
3. **See Changes**: Click "Live Preview" to see changes in real-time
4. **Save**: All changes are automatically saved to your browser's localStorage

## 📁 Files Structure

```
act2-main/
├── dashboard-js.html         # Pure JavaScript dashboard interface
├── dashboard-js.js          # Dashboard functionality (client-side only)
├── dashboard.css            # Dashboard styling
├── content-controller.js    # Website content controller
├── index.html              # Your main website (now configurable)
├── styles.css              # Website styles
└── script.js               # Website scripts
```

## ✨ Features

### 🎨 **Visual Content Editor**
- Edit all website sections through an intuitive interface
- Real-time preview of changes
- Image upload with instant preview
- Auto-save functionality

### 🔧 **Sections You Can Edit**
- **Hero/Banner**: Title, subtitle, button text, and hero image
- **Statistics**: Section title, subtitle, and all 4 stat values/labels
- **About Us**: Title, descriptions, and about image
- **How it Works**: Title and all 4 steps with descriptions
- **Best Doctors**: Title, subtitle, and doctor information
- **Client Testimonials**: Title and testimonial content

### 💾 **Data Management**
- **Auto-save**: Changes are automatically saved as you type
- **localStorage**: All data persists in your browser
- **Export/Import**: Save and load configurations as JSON files
- **Reset**: Restore original content anytime

### 🔄 **Live Preview**
- **Real-time updates**: See changes instantly in a separate window
- **URL preview**: Generate shareable preview links
- **Cross-window communication**: Dashboard and website sync automatically

## 🎯 How It Works

### Dashboard Side (`dashboard-js.html`)
1. **Content Forms**: Edit content through user-friendly forms
2. **Image Upload**: Drag & drop or click to upload images
3. **Auto-save**: Changes are saved to localStorage automatically
4. **Live Communication**: Sends updates to the main website

### Website Side (`index.html`)
1. **Content Controller**: Listens for configuration updates
2. **Dynamic Updates**: Applies changes to DOM elements in real-time
3. **Persistent Storage**: Saves configuration to localStorage
4. **URL Configuration**: Supports configuration via URL parameters

## 🛠️ Technical Implementation

### Data Flow
```
Dashboard Forms → JavaScript Config → localStorage → Website DOM
```

### Communication Methods
1. **localStorage**: Primary storage for configurations
2. **postMessage**: Real-time communication between windows
3. **URL Parameters**: For preview and sharing configurations

### Configuration Structure
```javascript
{
  hero: {
    title: "Your Title",
    subtitle: "Your Subtitle", 
    buttonText: "Button Text",
    image: "image-data-url"
  },
  stats: {
    title: "Stats Title",
    subtitle: "Stats Subtitle",
    stats: [
      { value: "25,356", label: "Patients Served" },
      // ... more stats
    ]
  },
  // ... other sections
}
```

## 🎮 Usage Instructions

### 1. Basic Editing
1. Open `dashboard-js.html`
2. Click any section in the blue sidebar (Hero, Stats, About Us, etc.)
3. Edit the content in the forms
4. Changes are saved automatically

### 2. Image Upload
1. Click on any image placeholder
2. Select an image file (JPEG, PNG, GIF, WebP)
3. Image is converted to base64 and saved
4. Preview updates immediately

### 3. Live Preview
1. Click "Live Preview" button
2. A new window opens with your website
3. Make changes in the dashboard
4. See updates in real-time in the preview window

### 4. Export/Import Configuration
1. **Export**: Click "Export Config" to download your settings as JSON
2. **Import**: Click "Import Config" to load a previously saved configuration
3. **Reset**: Click "Reset to Defaults" to restore original content

## 🔧 Customization

### Adding New Sections
1. **Dashboard**: Add new form fields in `dashboard-js.html`
2. **JavaScript**: Update `dashboard-js.js` to handle the new section
3. **Controller**: Add update logic in `content-controller.js`
4. **Website**: Ensure target elements exist in `index.html`

### Styling
- Modify `dashboard.css` for dashboard appearance
- Website styling remains in `styles.css`

## 🌐 Browser Compatibility

- **Modern Browsers**: Chrome, Firefox, Safari, Edge (latest versions)
- **Features Used**: localStorage, postMessage, FileReader API, base64 encoding
- **No Server Required**: Runs entirely in the browser

## 🔒 Data Storage

### localStorage Structure
```javascript
// Key: 'websiteConfig'
// Value: JSON string of configuration object
{
  "hero": { ... },
  "stats": { ... },
  "about": { ... },
  // ... other sections
}
```

### Data Persistence
- **Per Domain**: Data is stored per domain/origin
- **Browser Specific**: Each browser stores data separately
- **Persistent**: Data survives browser restarts
- **Size Limit**: ~5-10MB depending on browser

## 🚨 Limitations

1. **Browser Storage**: Limited to localStorage capacity
2. **Image Size**: Large images increase storage usage
3. **Single Domain**: Configuration doesn't sync across domains
4. **No Version Control**: No built-in versioning (use export/import)

## 🔧 Troubleshooting

### Dashboard Not Loading
- Check browser console for JavaScript errors
- Ensure all files are in the same directory
- Try refreshing the page

### Changes Not Saving
- Check if localStorage is enabled in your browser
- Clear browser cache and try again
- Check browser console for errors

### Live Preview Not Working
- Ensure popup blocker is disabled
- Check if both windows are from the same domain
- Try refreshing both dashboard and preview

### Images Not Uploading
- Check file size (keep under 1MB for best performance)
- Ensure file format is supported (JPEG, PNG, GIF, WebP)
- Check browser console for errors

## 🎯 Best Practices

1. **Regular Exports**: Export your configuration regularly as backup
2. **Image Optimization**: Compress images before uploading
3. **Browser Testing**: Test in different browsers for compatibility
4. **Content Length**: Keep text content reasonable for best performance

## 🔄 Updates and Maintenance

The dashboard is self-contained and requires no server maintenance. To update:

1. Replace the JavaScript files with newer versions
2. Export your current configuration first
3. Import your configuration after updating

## 💡 Tips

- **Auto-save**: Changes save automatically after 1 second of inactivity
- **Live Preview**: Keep the preview window open while editing
- **Keyboard Shortcuts**: Use Tab to navigate between form fields
- **Image Preview**: Click uploaded images to change them
- **Reset Safety**: Reset requires confirmation to prevent accidents

This pure JavaScript solution gives you full control over your website content without needing any server-side technology!
