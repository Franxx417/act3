// Pure JavaScript Dashboard for Static Website Control
class StaticWebsiteDashboard {
    constructor() {
        this.currentSection = 'hero';
        this.websiteWindow = null;
        this.contentConfig = this.loadConfig();
        // Inline SVG avatar (data URL) for missing images
        this.avatarDataUrl = 'data:image/svg+xml;base64,' + btoa(`<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e9f2ff"/><stop offset="100%" stop-color="#f5f7fb"/></linearGradient></defs><rect width="128" height="128" rx="12" fill="url(#g)"/><circle cx="64" cy="48" r="26" fill="#b9c7d6"/><rect x="24" y="80" width="80" height="32" rx="16" fill="#b9c7d6"/></svg>`);
        this.init();
    }

    // ---------- Image Library (reads from index.html + config) ----------
    async openImageLibrary(onPick) {
        const backdrop = document.getElementById('modal-backdrop');
        const lib = document.getElementById('image-library-modal');
        const grid = document.getElementById('image-library-grid');
        const pathInput = document.getElementById('image-path-input');
        const pathPreviewBtn = document.getElementById('image-path-preview');
        const pathSelectBtn = document.getElementById('image-path-select');
        const pathPreviewArea = document.getElementById('image-path-preview-area');
        const pathPreviewImg = document.getElementById('image-path-preview-img');
        if (!backdrop || !lib || !grid) return;

        const sources = await this.collectImageSources();
        grid.innerHTML = sources.map((src, i) => `
            <div class="img-cell" title="${src}">
                <img src="${src}" data-lib-src="${encodeURIComponent(src)}" alt="image ${i}">
            </div>
        `).join('');

        grid.querySelectorAll('img').forEach(img => {
            img.addEventListener('click', () => {
                const src = decodeURIComponent(img.getAttribute('data-lib-src'));
                if (onPick) onPick(src);
                backdrop.style.display = 'none';
                lib.style.display = 'none';
            });
            img.addEventListener('error', (e) => { e.currentTarget.src = this.avatarDataUrl; });
        });

        const close = document.getElementById('close-image-library');
        if (close) close.onclick = () => { backdrop.style.display='none'; lib.style.display='none'; };

        // Manual path preview/select
        if (pathPreviewBtn && pathInput && pathPreviewImg && pathPreviewArea) {
            pathPreviewBtn.onclick = () => {
                const src = pathInput.value.trim();
                if (!src) return;
                pathPreviewImg.src = src;
                pathPreviewImg.onerror = () => { pathPreviewImg.src = this.avatarDataUrl; };
                pathPreviewArea.style.display = 'block';
            };
        }
        if (pathSelectBtn && pathInput) {
            pathSelectBtn.onclick = () => {
                const src = pathInput.value.trim();
                if (!src) return;
                if (onPick) onPick(src);
                backdrop.style.display = 'none';
                lib.style.display = 'none';
            };
        }

        backdrop.style.display = 'block';
        lib.style.display = 'flex';
    }

    async collectImageSources() {
        const set = new Set();
        // From configuration (hero/about/doctor images)
        if (this.contentConfig?.hero?.image) set.add(this.contentConfig.hero.image);
        if (this.contentConfig?.about?.image) set.add(this.contentConfig.about.image);
        (this.contentConfig?.doctors?.doctors||[]).forEach(d => { if (d.image) set.add(d.image); });

        // Try a manifest for images (optional)
        try {
            const res = await fetch('images/manifest.json', { cache: 'no-cache' });
            if (res.ok) {
                const list = await res.json();
                if (Array.isArray(list)) list.forEach(p => set.add(p));
            }
        } catch (e) { /* ignore */ }

        // From index.html by parsing img src attributes
        try {
            const res = await fetch('index.html', { cache: 'no-cache' });
            if (res.ok) {
                const html = await res.text();
                const imgSrcs = Array.from(html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map(m => m[1]);
                imgSrcs.forEach(src => {
                    // Keep only images/ and relative paths
                    if (/^images\//i.test(src) || /\.(png|jpe?g|gif|webp|svg)$/i.test(src)) {
                        set.add(src);
                    }
                });
            }
        } catch (e) {
            // ignore network issues; rely on config and fallbacks
        }

        // Common known images in your repo (fallback guesses)
        ['images/image 1.png', 'images/mask group.png', 'images/Rectangle 409 (1).png', 'images/Rectangle 409 (2).png', 'images/Rectangle 409 (3).png']
            .forEach(src => set.add(src));

        return Array.from(set);
    }

    // Update a single stat row
    updateSingleStat(index) {
        const value = document.getElementById(`stat${index+1}-value`).value;
        const label = document.getElementById(`stat${index+1}-label`).value;
        this.contentConfig.stats.stats[index] = { value, label };
        this.saveConfig();
        this.updateLivePreview();
        this.showMessage(`Stat ${index+1} updated!`, 'success');
    }

    async init() {
        this.setupNavigation();
        this.setupFileUploads();
        this.setupUpdateButtons();
        
        // Load and sync with website content first
        await this.loadWebsiteContent();
        
        this.loadCurrentData();
        this.setupAutoSave();
        // Initial table renders
        this.renderDoctorsTable();
        this.renderTestimonialsTable();
    }

    // Update sync status indicator (now shows automatic sync status)
    updateSyncStatus(status, message) {
        // Removed manual sync status indicators since sync is now automatic
        console.log(`Auto-sync status: ${status} - ${message}`);
    }

    // Load actual content from index.html to sync with website
    async loadWebsiteContent() {
        this.updateSyncStatus('syncing', 'Syncing...');
        
        try {
            const response = await fetch('index.html');
            const html = await response.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            // Extract hero section data
            const heroTitle = doc.querySelector('#banner h1')?.textContent?.replace(/\s+/g, ' ').trim();
            const heroSubtitle = doc.querySelector('#banner .subtitle')?.textContent?.trim();
            const heroButton = doc.querySelector('#banner .btn-primary')?.textContent?.trim();
            const heroImage = doc.querySelector('#banner .hero-img')?.src || doc.querySelector('#banner .hero-img')?.getAttribute('src');
            
            // Extract stats data
            const statsTitle = doc.querySelector('#stats h2')?.textContent?.trim();
            const statsSubtitle = doc.querySelector('#stats .subtitle')?.textContent?.trim();
            const statElements = doc.querySelectorAll('#stats .stat');
            const stats = Array.from(statElements).map(stat => ({
                value: stat.querySelector('.value')?.textContent?.trim() || '',
                label: stat.querySelector('.label')?.textContent?.trim() || ''
            }));
            
            // Extract about section data
            const aboutTitle = doc.querySelector('#about h2')?.textContent?.trim();
            const aboutParagraphs = doc.querySelectorAll('#about .about-copy p');
            const aboutDescription1 = aboutParagraphs[0]?.textContent?.trim() || '';
            const aboutDescription2 = aboutParagraphs[1]?.textContent?.trim() || '';
            const aboutImage = doc.querySelector('#about .about-img')?.src || doc.querySelector('#about .about-img')?.getAttribute('src');
            
            // Extract how it works data
            const howTitle = doc.querySelector('#how h2')?.textContent?.trim();
            const stepElements = doc.querySelectorAll('#how .step-card');
            const steps = Array.from(stepElements).map(step => ({
                title: step.querySelector('h4')?.textContent?.replace(/\s+/g, ' ').trim() || '',
                description: step.querySelector('p')?.textContent?.trim() || ''
            }));
            
            // Extract doctors data
            const doctorsTitle = doc.querySelector('#doctors h2')?.textContent?.trim();
            const doctorsSubtitle = doc.querySelector('#doctors .subtitle')?.textContent?.trim();
            const doctorElements = doc.querySelectorAll('#doctors .doctor-card');
            const doctors = Array.from(doctorElements).map(doctor => ({
                name: doctor.querySelector('h4')?.textContent?.trim() || '',
                specialty: doctor.querySelector('.specialty')?.textContent?.replace(/[()]/g, '').trim() || '',
                rating: doctor.querySelectorAll('.stars')?.length || 5,
                description: doctor.querySelector('.desc')?.textContent?.trim() || '',
                image: doctor.querySelector('.doctor-img')?.src || doctor.querySelector('.doctor-img')?.getAttribute('src') || ''
            }));
            
            // Extract testimonials data
            const testimonialsTitle = doc.querySelector('#testimonials h2')?.textContent?.trim();
            const testimonialElements = doc.querySelectorAll('#testimonials .t-card');
            const testimonials = Array.from(testimonialElements).map(testimonial => ({
                title: testimonial.querySelector('.t-title')?.textContent?.trim() || '',
                body: testimonial.querySelector('.t-body')?.textContent?.trim() || '',
                author: testimonial.querySelector('.t-author')?.textContent?.trim() || '',
                rating: testimonial.querySelectorAll('.t-stars')?.length || 5
            }));
            
            // Update configuration with extracted data
            this.contentConfig = {
                hero: {
                    title: heroTitle || this.contentConfig.hero.title,
                    subtitle: heroSubtitle || this.contentConfig.hero.subtitle,
                    buttonText: heroButton || this.contentConfig.hero.buttonText,
                    image: heroImage || this.contentConfig.hero.image
                },
                stats: {
                    title: statsTitle || this.contentConfig.stats.title,
                    subtitle: statsSubtitle || this.contentConfig.stats.subtitle,
                    stats: stats.length > 0 ? stats : this.contentConfig.stats.stats
                },
                about: {
                    title: aboutTitle || this.contentConfig.about.title,
                    description1: aboutDescription1 || this.contentConfig.about.description1,
                    description2: aboutDescription2 || this.contentConfig.about.description2,
                    image: aboutImage || this.contentConfig.about.image
                },
                how: {
                    title: howTitle || this.contentConfig.how.title,
                    steps: steps.length > 0 ? steps : this.contentConfig.how.steps
                },
                doctors: {
                    title: doctorsTitle || this.contentConfig.doctors.title,
                    subtitle: doctorsSubtitle || this.contentConfig.doctors.subtitle,
                    doctors: doctors.length > 0 ? doctors : this.contentConfig.doctors.doctors
                },
                testimonials: {
                    title: testimonialsTitle || this.contentConfig.testimonials.title,
                    testimonials: testimonials.length > 0 ? testimonials : this.contentConfig.testimonials.testimonials
                }
            };
            
            this.saveConfig();
            this.updateSyncStatus('', 'Synced');
            this.showMessage('Website content synchronized successfully!', 'success');
            
        } catch (error) {
            console.error('Error loading website content:', error);
            this.updateSyncStatus('error', 'Sync Error');
            this.showMessage('Could not sync with website content. Using default values.', 'error');
        }
    }

    // Load configuration from localStorage
    loadConfig() {
        const defaultConfig = {
            hero: {
                title: "Our Best Doctors Online",
                subtitle: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
                buttonText: "Schedule Appointment",
                image: "images/image 1.png"
            },
            stats: {
                title: "Our Stats show that we've Happy Patients",
                subtitle: "And excellence partiality estimating terminated day everything.",
                stats: [
                    { value: "25,356", label: "Patients Served" },
                    { value: "6,050", label: "Consultations this week" },
                    { value: "21", label: "Locations" },
                    { value: "95%", label: "Success Rate" }
                ]
            },
            about: {
                title: "We are committed to providing world-class healthcare services.",
                description1: "We provide innovative online consultation services. Our experienced doctors and medical professionals ensure you receive the best possible care from the comfort of your home.",
                description2: "With years of experience in telemedicine, we have helped thousands of patients get timely advice, prescriptions, and follow-up care. Connect with qualified providers available 24/7 to address your concerns.",
                image: "images/mask group.png"
            },
            how: {
                title: "We have been providing great health solutions service.",
                steps: [
                    { title: "Create Account", description: "Latter person am secure of estate genius at." },
                    { title: "Search Doctor", description: "Latter person am secure of estate genius at." },
                    { title: "Schedule Appointment", description: "Latter person am secure of estate genius at." },
                    { title: "Start Consultation", description: "Latter person am secure of estate genius at." }
                ]
            },
            doctors: {
                title: "Our Best Doctors",
                subtitle: "Beyond genius rarely enough passed is up.",
                doctors: [
                    { name: "Dr. Andrew", specialty: "Surgeon", rating: 5, description: "And excellence partiality estimating terminated day everything.", image: "images/Rectangle 409 (1).png" },
                    { name: "Dr. Brown", specialty: "Oncologist", rating: 5, description: "And excellence partiality estimating terminated day everything.", image: "images/Rectangle 409 (2).png" },
                    { name: "Dr. Shaun", specialty: "Surgeon", rating: 5, description: "And excellence partiality estimating terminated day everything.", image: "images/Rectangle 409 (3).png" },
                    { name: "Dr. Emma", specialty: "Pediatrician", rating: 5, description: "Dedicated pediatrician providing comprehensive care for children and families.", image: "images/Rectangle 409 (4).png" },
                    { name: "Dr. Lee", specialty: "Cardiologist", rating: 5, description: "Expert in heart disease treatment and preventative care with 12+ years experience.", image: "images/Rectangle 409.png" },
                    { name: "Dr. Sophia", specialty: "Dermatologist", rating: 5, description: "Specialist in skin conditions and cosmetic dermatology treatments.", image: "images/placeholder-doctor.png" },
                    { name: "Dr. Michael", specialty: "Neurologist", rating: 5, description: "Focused on disorders of the nervous system and complex diagnostics.", image: "images/placeholder-doctor.png" },
                    { name: "Dr. Olivia", specialty: "Gynaecologist", rating: 5, description: "Committed to women's health and preventative care.", image: "images/placeholder-doctor.png" },
                    { name: "Dr. Daniel", specialty: "Orthopedic", rating: 5, description: "Treating musculoskeletal injuries with minimally invasive procedures.", image: "images/placeholder-doctor.png" }
                ]
            },
            testimonials: {
                title: "What Clients say about Us",
                testimonials: [
                    { title: "My best pick so far", body: "Warrant present garrets limited cordial in inquiry to. Supported me sweetness behaviour shameless excellent so arranging.", author: "Paul", rating: 5 },
                    { title: "Never this amazed", body: "Warrant present garrets limited cordial in inquiry to. Supported me sweetness behaviour shameless excellent so arranging.", author: "Julian Vidal", rating: 5 },
                    { title: "Thank you!", body: "Warrant present garrets limited cordial in inquiry to. Supported me sweetness behaviour shameless excellent so arranging.", author: "Fabian Vidal", rating: 5 },
                    { title: "Fantastic support", body: "Quick responses and very knowledgeable doctors. Highly recommended.", author: "Amira", rating: 5 },
                    { title: "Smooth process", body: "Booking and consultation were seamless. Great experience overall.", author: "Leo", rating: 5 },
                    { title: "Very satisfied", body: "Professional and friendly. I felt heard and cared for.", author: "Sofia", rating: 5 }
                ]
            }
        };

        const saved = localStorage.getItem('websiteConfig');
        return saved ? { ...defaultConfig, ...JSON.parse(saved) } : defaultConfig;
    }

    // Save configuration to localStorage
    saveConfig() {
        localStorage.setItem('websiteConfig', JSON.stringify(this.contentConfig));
    }

    // Setup sidebar navigation
    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.switchSection(section);
            });
        });
    }

    // Switch between different sections
    switchSection(section) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.section-editor').forEach(editor => {
            editor.classList.remove('active');
        });
        document.getElementById(`${section}-editor`).classList.add('active');

        this.currentSection = section;
    }

    // Setup file upload functionality
    setupFileUploads() {
        // Hero image upload
        this.setupImageUpload('hero', 'hero-image-upload', 'hero-upload-placeholder', 'hero-preview');
        
        // About image upload
        this.setupImageUpload('about', 'about-image-upload', 'about-upload-placeholder', 'about-preview');
    }

    setupImageUpload(section, uploadId, placeholderId, previewId) {
        const upload = document.getElementById(uploadId);
        const placeholder = document.getElementById(placeholderId);
        const preview = document.getElementById(previewId);

        if (!upload || !placeholder || !preview) return;

        placeholder.addEventListener('click', () => {
            upload.click();
        });

        upload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                // Validate file type
                if (!file.type.startsWith('image/')) {
                    this.showMessage('Please select a valid image file.', 'error');
                    return;
                }
                
                // Validate file size (5MB limit)
                if (file.size > 5 * 1024 * 1024) {
                    this.showMessage('Image size should be less than 5MB.', 'error');
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = (e) => {
                    const dataUrl = e.target.result;
                    preview.src = dataUrl;
                    
                    // Update config
                    this.contentConfig[section].image = dataUrl;
                    this.saveConfig();
                    
                    // Update live preview if open
                    this.updateLivePreview();
                    
                    this.showMessage(`${section.charAt(0).toUpperCase() + section.slice(1)} image updated successfully!`, 'success');
                };
                reader.onerror = () => {
                    this.showMessage('Error reading image file.', 'error');
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Setup update buttons
    setupUpdateButtons() {
        const b = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        b('update-hero', () => this.updateHeroSection());
        b('update-stats', () => this.updateStatsSection());
        b('update-about', () => this.updateAboutSection());
        b('update-how', () => this.updateHowSection());
        b('update-doctors', () => this.updateDoctorsSection());
        b('update-testimonials', () => this.updateTestimonialsSection());
        // Per-row stat updates
        ['1','2','3','4'].forEach(n => {
            const btn = document.getElementById(`update-stat-${n}`);
            if (btn) btn.addEventListener('click', () => this.updateSingleStat(parseInt(n)-1));
        });
        // Per-row steps updates
        ['1','2','3','4'].forEach(n => {
            const btn = document.getElementById(`update-step-${n}`);
            if (btn) btn.addEventListener('click', () => this.updateSingleStep(parseInt(n)-1));
        });

        b('preview-changes', () => this.previewChanges());
        b('live-preview', () => this.openLivePreview());
        // Global preview button (always available if present)
        b('preview-site', () => this.openLivePreview());
        // Sync button functionality removed - auto-sync is now handled automatically

        // Doctors table UI events
        const addDocBtn = document.getElementById('add-doctor');
        if (addDocBtn) addDocBtn.addEventListener('click', () => this.openDoctorModal());
        const docSearch = document.getElementById('doctors-search');
        if (docSearch) docSearch.addEventListener('input', () => { this.doctorsSearch = docSearch.value; this.renderDoctorsTable(); });
        const docPageSize = document.getElementById('doctors-page-size');
        if (docPageSize) docPageSize.addEventListener('change', () => { this.doctorsPageSize = parseInt(docPageSize.value); this.doctorsPage = 1; this.renderDoctorsTable(); });

        // Testimonials table UI events
        const addTBtn = document.getElementById('add-testimonial');
        if (addTBtn) addTBtn.addEventListener('click', () => this.openTestimonialModal());
        const tSearch = document.getElementById('t-search');
        if (tSearch) tSearch.addEventListener('input', () => { this.tSearch = tSearch.value; this.renderTestimonialsTable(); });
        const tPageSize = document.getElementById('t-page-size');
        if (tPageSize) tPageSize.addEventListener('change', () => { this.tPageSize = parseInt(tPageSize.value); this.tPage = 1; this.renderTestimonialsTable(); });
    }

    // Setup auto-save functionality
    setupAutoSave() {
        const inputs = document.querySelectorAll('input, textarea');
        inputs.forEach(input => {
            const events = ['input', 'change', 'blur'];
            events.forEach(event => {
                input.addEventListener(event, () => {
                    clearTimeout(this.autoSaveTimeout);
                    this.autoSaveTimeout = setTimeout(() => {
                        this.collectCurrentData();
                        this.saveConfig();
                        this.updateLivePreview();
                        
                        // Show brief auto-save indicator
                        this.showAutoSaveIndicator();
                    }, 500); // Reduced delay for more responsive updates
                });
            });
        });
    }
    
    // Show auto-save indicator
    showAutoSaveIndicator() {
        // Remove existing indicators
        const existingIndicators = document.querySelectorAll('.auto-save-indicator');
        existingIndicators.forEach(ind => ind.remove());
        
        // Create new indicator
        const indicator = document.createElement('div');
        indicator.className = 'auto-save-indicator';
        indicator.textContent = 'Auto-saved';
        indicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 8px 16px;
            border-radius: 4px;
            font-size: 14px;
            z-index: 10000;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(indicator);
        
        // Animate in
        setTimeout(() => {
            indicator.style.opacity = '1';
        }, 10);
        
        // Animate out and remove
        setTimeout(() => {
            indicator.style.opacity = '0';
            setTimeout(() => {
                indicator.remove();
            }, 300);
        }, 1500);
    }

    // Load current data into form fields
    loadCurrentData() {
        // Hero section
        document.getElementById('hero-title').value = this.contentConfig.hero.title;
        document.getElementById('hero-subtitle').value = this.contentConfig.hero.subtitle;
        document.getElementById('hero-button-text').value = this.contentConfig.hero.buttonText;
        document.getElementById('hero-preview').src = this.contentConfig.hero.image;

        // Stats section
        document.getElementById('stats-title').value = this.contentConfig.stats.title;
        document.getElementById('stats-subtitle').value = this.contentConfig.stats.subtitle;
        this.contentConfig.stats.stats.forEach((stat, index) => {
            document.getElementById(`stat${index + 1}-value`).value = stat.value;
            document.getElementById(`stat${index + 1}-label`).value = stat.label;
        });

        // About section
        document.getElementById('about-title').value = this.contentConfig.about.title;
        document.getElementById('about-description1').value = this.contentConfig.about.description1;
        document.getElementById('about-description2').value = this.contentConfig.about.description2;
        document.getElementById('about-preview').src = this.contentConfig.about.image;

        // How section
        document.getElementById('how-title').value = this.contentConfig.how.title;
        this.contentConfig.how.steps.forEach((step, index) => {
            document.getElementById(`step${index + 1}-title`).value = step.title;
            document.getElementById(`step${index + 1}-desc`).value = step.description;
        });

        // Doctors section (support both simple inputs and table-based UI)
        const dTitle = document.getElementById('doctors-title');
        const dSub = document.getElementById('doctors-subtitle');
        if (dTitle) dTitle.value = this.contentConfig.doctors.title;
        if (dSub) dSub.value = this.contentConfig.doctors.subtitle;
        // Only populate per-item inputs if they exist
        this.contentConfig.doctors.doctors.forEach((doctor, index) => {
            const n = document.getElementById(`doctor${index + 1}-name`);
            const s = document.getElementById(`doctor${index + 1}-specialty`);
            const d = document.getElementById(`doctor${index + 1}-desc`);
            if (n) n.value = doctor.name;
            if (s) s.value = doctor.specialty;
            if (d) d.value = doctor.description;
        });

        // Testimonials section (support both simple inputs and table-based UI)
        const tTitle = document.getElementById('testimonials-title');
        if (tTitle) tTitle.value = this.contentConfig.testimonials.title;
        this.contentConfig.testimonials.testimonials.forEach((testimonial, index) => {
            const tt = document.getElementById(`testimonial${index + 1}-title`);
            const tb = document.getElementById(`testimonial${index + 1}-body`);
            const ta = document.getElementById(`testimonial${index + 1}-author`);
            if (tt) tt.value = testimonial.title;
            if (tb) tb.value = testimonial.body;
            if (ta) ta.value = testimonial.author;
        });
    }

    // Collect current data from form fields
    collectCurrentData() {
        // Hero section
        this.contentConfig.hero = {
            title: document.getElementById('hero-title').value,
            subtitle: document.getElementById('hero-subtitle').value,
            buttonText: document.getElementById('hero-button-text').value,
            image: document.getElementById('hero-preview').src
        };

        // Stats section
        this.contentConfig.stats = {
            title: document.getElementById('stats-title').value,
            subtitle: document.getElementById('stats-subtitle').value,
            stats: [
                { value: document.getElementById('stat1-value').value, label: document.getElementById('stat1-label').value },
                { value: document.getElementById('stat2-value').value, label: document.getElementById('stat2-label').value },
                { value: document.getElementById('stat3-value').value, label: document.getElementById('stat3-label').value },
                { value: document.getElementById('stat4-value').value, label: document.getElementById('stat4-label').value }
            ]
        };

        // About section
        this.contentConfig.about = {
            title: document.getElementById('about-title').value,
            description1: document.getElementById('about-description1').value,
            description2: document.getElementById('about-description2').value,
            image: document.getElementById('about-preview').src
        };

        // How section
        this.contentConfig.how = {
            title: document.getElementById('how-title').value,
            steps: [
                { title: document.getElementById('step1-title').value, description: document.getElementById('step1-desc').value },
                { title: document.getElementById('step2-title').value, description: document.getElementById('step2-desc').value },
                { title: document.getElementById('step3-title').value, description: document.getElementById('step3-desc').value },
                { title: document.getElementById('step4-title').value, description: document.getElementById('step4-desc').value }
            ]
        };

        // Doctors section: only rebuild from per-item inputs if they exist; otherwise keep current list
        const dTitleIn = document.getElementById('doctors-title');
        const dSubIn = document.getElementById('doctors-subtitle');
        if (dTitleIn || dSubIn) {
            this.contentConfig.doctors.title = dTitleIn ? dTitleIn.value : this.contentConfig.doctors.title;
            this.contentConfig.doctors.subtitle = dSubIn ? dSubIn.value : this.contentConfig.doctors.subtitle;
        }
        const d1n = document.getElementById('doctor1-name');
        const d2n = document.getElementById('doctor2-name');
        if (d1n && d2n) {
            this.contentConfig.doctors.doctors = [
                { name: d1n.value, specialty: document.getElementById('doctor1-specialty').value, description: document.getElementById('doctor1-desc').value },
                { name: d2n.value, specialty: document.getElementById('doctor2-specialty').value, description: document.getElementById('doctor2-desc').value }
            ];
        }

        // Testimonials section: update title if input exists; only rebuild list from inputs if they exist
        const tTitleIn = document.getElementById('testimonials-title');
        if (tTitleIn) this.contentConfig.testimonials.title = tTitleIn.value;
        const t1 = document.getElementById('testimonial1-title');
        const t2 = document.getElementById('testimonial2-title');
        if (t1 && t2) {
            this.contentConfig.testimonials.testimonials = [
                { title: document.getElementById('testimonial1-title').value, body: document.getElementById('testimonial1-body').value, author: document.getElementById('testimonial1-author').value },
                { title: document.getElementById('testimonial2-title').value, body: document.getElementById('testimonial2-body').value, author: document.getElementById('testimonial2-author').value }
            ];
        }
    }

    // Update Hero Section
    async updateHeroSection() {
        const button = document.getElementById('update-hero');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('Hero section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating hero section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update a single step row
    updateSingleStep(index) {
        const title = document.getElementById(`step${index+1}-title`).value;
        const description = document.getElementById(`step${index+1}-desc`).value;
        this.contentConfig.how.steps[index] = { title, description };
        this.saveConfig();
        this.updateLivePreview();
        this.showMessage(`Step ${index+1} updated!`, 'success');
    }

    // Update Testimonials Section
    async updateTestimonialsSection() {
        const button = document.getElementById('update-testimonials');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('Testimonials section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating testimonials section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update Stats Section
    async updateStatsSection() {
        const button = document.getElementById('update-stats');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('Stats section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating stats section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update About Section
    async updateAboutSection() {
        const button = document.getElementById('update-about');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('About section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating about section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update How Section
    async updateHowSection() {
        const button = document.getElementById('update-how');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('How it Works section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating how section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update Doctors Section
    async updateDoctorsSection() {
        const button = document.getElementById('update-doctors');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('Doctors section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating doctors section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // Update Testimonials Section
    async updateTestimonialsSection() {
        const button = document.getElementById('update-testimonials');
        const originalText = button.textContent;
        
        button.innerHTML = '<span class="loading"></span> Updating...';
        button.disabled = true;

        try {
            this.collectCurrentData();
            this.saveConfig();
            this.updateLivePreview();
            this.showMessage('Testimonials section updated successfully!', 'success');
        } catch (error) {
            this.showMessage('Error updating testimonials section: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    // ---------- Doctors Table (CRUD + Sort + Pagination) ----------
    renderDoctorsTable() {
        this.doctorsPage = this.doctorsPage || 1;
        this.doctorsPageSize = this.doctorsPageSize || 10;
        this.doctorsSearch = this.doctorsSearch || '';
        this.doctorsSortKey = this.doctorsSortKey || 'id';
        this.doctorsSortDir = this.doctorsSortDir || 'asc';
        const target = document.getElementById('doctors-table');
        if (!target) return;

        let rows = this.contentConfig.doctors.doctors.map((d, i) => ({...d, id: i+1}))
            .filter(r => (r.name + ' ' + r.specialty + ' ' + (r.description||'')).toLowerCase().includes(this.doctorsSearch.toLowerCase()));

        // Sorting
        const dir = this.doctorsSortDir === 'asc' ? 1 : -1;
        rows.sort((a,b) => {
            const key = this.doctorsSortKey;
            const va = (a[key]??'').toString().toLowerCase();
            const vb = (b[key]??'').toString().toLowerCase();
            if (va < vb) return -1*dir;
            if (va > vb) return 1*dir;
            return 0;
        });

        const total = rows.length;
        const start = (this.doctorsPage-1) * this.doctorsPageSize;
        const end = Math.min(total, start + this.doctorsPageSize);
        const pageRows = rows.slice(start, end);

        const sortArrow = (key) => this.doctorsSortKey===key ? `<span class="sort-indicator">${this.doctorsSortDir==='asc'?'▲':'▼'}</span>` : '';

        target.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th class="sortable" data-sort="id">ID ${sortArrow('id')}</th>
                        <th>Doctor Image</th>
                        <th class="sortable" data-sort="name">Doctor Name ${sortArrow('name')}</th>
                        <th class="sortable" data-sort="specialty">Qualification ${sortArrow('specialty')}</th>
                        <th class="sortable" data-sort="rating">Rating (1-5 Stars) ${sortArrow('rating')}</th>
                        <th>Short Description</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${pageRows.map((r) => `
                        <tr>
                            <td>${r.id}</td>
                            <td>
                                <img class="doc-thumb" src="${r.image || this.avatarDataUrl}" alt="doctor" data-doc-thumb="${r.id-1}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid #e1e8ed;background:#fff"/>
                            </td>
                            <td>${r.name||''}</td>
                            <td>${r.specialty||''}</td>
                            <td><span class="stars">${'★'.repeat(parseInt(r.rating||5))}</span></td>
                            <td>${r.description || ''}</td>
                            <td>
                                <button class="btn btn-primary small" data-doc-action="edit" data-idx="${r.id-1}">Edit</button>
                                <button class="btn btn-danger small" data-doc-action="delete" data-idx="${r.id-1}">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        // Bind sorting
        target.querySelectorAll('th.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const key = th.getAttribute('data-sort');
                if (this.doctorsSortKey === key) {
                    this.doctorsSortDir = this.doctorsSortDir === 'asc' ? 'desc' : 'asc';
                } else {
                    this.doctorsSortKey = key;
                    this.doctorsSortDir = 'asc';
                }
                this.renderDoctorsTable();
            });
        });

        // Pagination footer with info + Prev/Next
        const pages = Math.max(1, Math.ceil(total / this.doctorsPageSize));
        const pag = document.getElementById('doctors-pagination');
        if (pag) {
            pag.innerHTML = '';

            const info = document.createElement('div');
            info.className = 'info';
            info.textContent = `Showing ${total ? start+1 : 0} to ${end} of ${total} entries`;

            const ctrls = document.createElement('div');
            const prev = document.createElement('button');
            prev.className = 'page-btn';
            prev.textContent = 'Previous';
            prev.disabled = this.doctorsPage === 1;
            prev.addEventListener('click', () => { if (this.doctorsPage>1) { this.doctorsPage--; this.renderDoctorsTable(); } });
            ctrls.appendChild(prev);

            const num = document.createElement('button');
            num.className = 'page-btn active';
            num.textContent = String(this.doctorsPage);
            ctrls.appendChild(num);

            const next = document.createElement('button');
            next.className = 'page-btn';
            next.textContent = 'Next';
            next.disabled = this.doctorsPage >= pages;
            next.addEventListener('click', () => { if (this.doctorsPage < pages) { this.doctorsPage++; this.renderDoctorsTable(); } });
            ctrls.appendChild(next);

            pag.appendChild(info);
            pag.appendChild(ctrls);
        }

        // Row actions
        target.querySelectorAll('[data-doc-action]')?.forEach(btn => {
            const idx = parseInt(btn.getAttribute('data-idx'));
            const action = btn.getAttribute('data-doc-action');
            if (action === 'edit') btn.addEventListener('click', () => this.openDoctorModal(idx));
            if (action === 'delete') btn.addEventListener('click', () => this.deleteDoctor(idx));
        });

        // Clicking the thumbnail opens the edit modal
        target.querySelectorAll('img.doc-thumb')?.forEach(img => {
            const idx = parseInt(img.getAttribute('data-doc-thumb'));
            img.addEventListener('error', (e) => { e.currentTarget.src = this.avatarDataUrl; });
            img.style.cursor = 'pointer';
            img.addEventListener('click', () => this.openDoctorModal(idx));
        });
    }

    openDoctorModal(index = null) {
        this.editDoctorIndex = index;
        const backdrop = document.getElementById('modal-backdrop');
        const modal = document.getElementById('doctor-modal');
        if (!backdrop || !modal) return;
        const titleEl = document.getElementById('doctor-modal-title');
        if (titleEl) titleEl.textContent = index===null ? 'Add Doctor' : 'Edit Doctor';

        const doc = index===null ? { name:'', specialty:'', rating:5, description:'', image:'' } : (this.contentConfig.doctors.doctors[index] || {});
        const prev = document.getElementById('doc-image-preview');
        const uploader = document.getElementById('doc-image-upload');
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
        setVal('doc-name', doc.name);
        setVal('doc-qual', doc.specialty);
        setVal('doc-rating', doc.rating || 5);
        setVal('doc-desc', doc.description);
        if (prev) { prev.src = doc.image || this.avatarDataUrl; prev.style.display = 'block'; }
        if (uploader) {
            uploader.value = '';
            uploader.onchange = (e) => {
                const f = e.target.files[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = (ev) => { if (prev) { prev.src = ev.target.result; prev.style.display='block'; } };
                reader.readAsDataURL(f);
            };
        }

        backdrop.style.display = 'block';
        modal.style.display = 'flex';

        const close = document.getElementById('close-doctor-modal');
        const save = document.getElementById('save-doctor');
        if (close) close.onclick = () => { backdrop.style.display='none'; modal.style.display='none'; };
        if (save) save.onclick = () => {
            const newDoc = {
                name: document.getElementById('doc-name')?.value || '',
                specialty: document.getElementById('doc-qual')?.value || '',
                rating: parseInt(document.getElementById('doc-rating')?.value) || 5,
                description: document.getElementById('doc-desc')?.value || '',
                image: prev?.src || ''
            };
            if (this.editDoctorIndex===null) this.contentConfig.doctors.doctors.push(newDoc);
            else this.contentConfig.doctors.doctors[this.editDoctorIndex] = newDoc;
            this.saveConfig();
            this.renderDoctorsTable();
            this.updateLivePreview();
            this.showMessage('Doctor saved! Click "Update" to apply changes to the website.', 'success');
            backdrop.style.display='none'; modal.style.display='none';
        };

        // Image library button
        const libBtn = document.getElementById('open-image-library');
        if (libBtn) {
            libBtn.onclick = async () => {
                await this.openImageLibrary((src) => {
                    if (prev) { prev.src = src; prev.style.display = 'block'; }
                });
            };
        }
    }

    deleteDoctor(index) {
        if (!confirm('Delete this doctor?')) return;
        this.contentConfig.doctors.doctors.splice(index,1);
        this.saveConfig();
        this.renderDoctorsTable();
        this.updateLivePreview();
        this.showMessage('Doctor deleted. Click "Update" to apply changes to the website.', 'success');
    }

    // ---------- Testimonials Table (CRUD + Pagination) ----------
    renderTestimonialsTable() {
        this.tPage = this.tPage || 1;
        this.tPageSize = this.tPageSize || 10;
        this.tSearch = this.tSearch || '';
        const target = document.getElementById('testimonials-table');
        if (!target) return;

        const rows = this.contentConfig.testimonials.testimonials.map((t, i) => ({...t, id: i+1}))
            .filter(r => (r.title + ' ' + r.body + ' ' + r.author).toLowerCase().includes(this.tSearch.toLowerCase()));

        const total = rows.length;
        const start = (this.tPage-1) * this.tPageSize;
        const end = Math.min(total, start + this.tPageSize);
        const pageRows = rows.slice(start, end);

        target.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Comment Title</th>
                        <th>Comment Description</th>
                        <th>Rating (1-5 Stars)</th>
                        <th>Name of Commenter</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${pageRows.map((r) => `
                        <tr>
                            <td>${r.id}</td>
                            <td>${r.title||''}</td>
                            <td>${r.body||''}</td>
                            <td><span class="stars">${'★'.repeat(parseInt(r.rating||5))}</span></td>
                            <td>${r.author||''}</td>
                            <td>
                                <button class="btn btn-primary small" data-t-action="edit" data-idx="${r.id-1}">Edit</button>
                                <button class="btn btn-danger small" data-t-action="delete" data-idx="${r.id-1}">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        // Pagination footer with info + Prev/Next
        const pages = Math.max(1, Math.ceil(total / this.tPageSize));
        const pag = document.getElementById('t-pagination');
        if (pag) {
            pag.innerHTML = '';

            const info = document.createElement('div');
            info.className = 'info';
            info.textContent = `Showing ${total ? start+1 : 0} to ${end} of ${total} entries`;

            const ctrls = document.createElement('div');
            const prev = document.createElement('button');
            prev.className = 'page-btn';
            prev.textContent = 'Previous';
            prev.disabled = this.tPage === 1;
            prev.addEventListener('click', () => { if (this.tPage>1) { this.tPage--; this.renderTestimonialsTable(); } });
            ctrls.appendChild(prev);

            const num = document.createElement('button');
            num.className = 'page-btn active';
            num.textContent = String(this.tPage);
            ctrls.appendChild(num);

            const next = document.createElement('button');
            next.className = 'page-btn';
            next.textContent = 'Next';
            next.disabled = this.tPage >= pages;
            next.addEventListener('click', () => { if (this.tPage < pages) { this.tPage++; this.renderTestimonialsTable(); } });
            ctrls.appendChild(next);

            pag.appendChild(info);
            pag.appendChild(ctrls);
        }

        // Row actions
        target.querySelectorAll('[data-t-action]')?.forEach(btn => {
            const idx = parseInt(btn.getAttribute('data-idx'));
            const action = btn.getAttribute('data-t-action');
            if (action === 'edit') btn.addEventListener('click', () => this.openTestimonialModal(idx));
            if (action === 'delete') btn.addEventListener('click', () => this.deleteTestimonial(idx));
        });
    }

    openTestimonialModal(index = null) {
        this.editTestimonialIndex = index;
        const backdrop = document.getElementById('modal-backdrop');
        const modal = document.getElementById('t-modal');
        if (!backdrop || !modal) return;
        const titleEl = document.getElementById('t-modal-title');
        if (titleEl) titleEl.textContent = index===null ? 'Add Comment' : 'Edit Comment';

        const t = index===null ? { title:'', body:'', author:'', rating:5 } : (this.contentConfig.testimonials.testimonials[index] || {});
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
        setVal('t-title', t.title);
        setVal('t-body', t.body);
        setVal('t-author', t.author);
        setVal('t-rating', t.rating || 5);

        backdrop.style.display = 'block';
        modal.style.display = 'flex';

        const close = document.getElementById('close-t-modal');
        const save = document.getElementById('save-testimonial');
        if (close) close.onclick = () => { backdrop.style.display='none'; modal.style.display='none'; };
        if (save) save.onclick = () => {
            const newT = {
                title: document.getElementById('t-title')?.value || '',
                body: document.getElementById('t-body')?.value || '',
                author: document.getElementById('t-author')?.value || '',
                rating: parseInt(document.getElementById('t-rating')?.value) || 5
            };
            if (this.editTestimonialIndex===null) this.contentConfig.testimonials.testimonials.push(newT);
            else this.contentConfig.testimonials.testimonials[this.editTestimonialIndex] = newT;
            this.saveConfig();
            this.renderTestimonialsTable();
            this.updateLivePreview();
            this.showMessage('Comment saved! Click "Update" to apply changes to the website.', 'success');
            backdrop.style.display='none'; modal.style.display='none';
        };
    }

    deleteTestimonial(index) {
        if (!confirm('Delete this comment?')) return;
        this.contentConfig.testimonials.testimonials.splice(index,1);
        this.saveConfig();
        this.renderTestimonialsTable();
        this.updateLivePreview();
        this.showMessage('Comment deleted. Click "Update" to apply changes to the website.', 'success');
    }

    // Preview changes in new tab
    previewChanges() {
        // Save current configuration first
        this.collectCurrentData();
        this.saveConfig();
        
        // Simply open index.html - it will load config from localStorage
        window.open('index.html', '_blank');
    }

    // Open live preview
    openLivePreview() {
        // Save current configuration first
        this.collectCurrentData();
        this.saveConfig();
        
        if (this.websiteWindow && !this.websiteWindow.closed) {
            this.websiteWindow.focus();
            // Refresh the preview window to load latest config
            this.websiteWindow.location.reload();
        } else {
            this.websiteWindow = window.open('index.html', 'livePreview', 'width=1200,height=800');
            
            // Wait for the window to load, then send config
            if (this.websiteWindow) {
                this.websiteWindow.addEventListener('load', () => {
                    setTimeout(() => {
                        this.updateLivePreview();
                    }, 100);
                });
            }
        }
    }

    // Update live preview window
    updateLivePreview() {
        // Always save to localStorage first
        this.collectCurrentData();
        this.saveConfig();
        
        if (this.websiteWindow && !this.websiteWindow.closed) {
            try {
                // Try postMessage first
                this.websiteWindow.postMessage({
                    type: 'UPDATE_CONTENT',
                    config: this.contentConfig
                }, '*');
                
                // Also try to trigger a reload if postMessage might not work
                setTimeout(() => {
                    if (this.websiteWindow && !this.websiteWindow.closed) {
                        try {
                            this.websiteWindow.location.reload();
                        } catch (e) {
                            console.log('Could not reload preview window, but config is saved');
                        }
                    }
                }, 100);
            } catch (error) {
                console.log('PostMessage failed, config saved to localStorage for next page load');
                // If postMessage fails, the page will load config from localStorage on next reload
            }
        }
    }

    // Generate preview URL (simplified - uses localStorage instead of URL params)
    generatePreviewUrl() {
        // No longer needed since we use localStorage, but keeping for compatibility
        return 'index.html';
    }

    // Show success/error messages
    showMessage(text, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());

        // Create new message
        const message = document.createElement('div');
        message.className = `message ${type}`;
        message.textContent = text;

        // Insert at the top of the current editor
        const activeEditor = document.querySelector('.section-editor.active .editor-content');
        activeEditor.insertBefore(message, activeEditor.firstChild);

        // Auto-remove after 3 seconds
        setTimeout(() => {
            message.remove();
        }, 3000);
    }

    // Export configuration
    exportConfig() {
        this.collectCurrentData();
        const dataStr = JSON.stringify(this.contentConfig, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = 'website-config.json';
        link.click();
        
        URL.revokeObjectURL(url);
    }

    // Import configuration
    importConfig(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const config = JSON.parse(e.target.result);
                this.contentConfig = { ...this.contentConfig, ...config };
                this.saveConfig();
                this.loadCurrentData();
                this.updateLivePreview();
                this.showMessage('Configuration imported successfully!', 'success');
            } catch (error) {
                this.showMessage('Error importing configuration file.', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Reset to defaults
    resetToDefaults() {
        if (confirm('Are you sure you want to reset all content to defaults? This cannot be undone.')) {
            localStorage.removeItem('websiteConfig');
            this.contentConfig = this.loadConfig();
            this.loadCurrentData();
            this.updateLivePreview();
            this.showMessage('Content reset to defaults successfully!', 'success');
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const dashboard = new StaticWebsiteDashboard();
    // Make dashboard globally available (so you can call dashboard.exportConfig() from console if needed)
    window.dashboard = dashboard;
});

// Listen for messages from the main website
window.addEventListener('message', (event) => {
    if (event.data.type === 'CONTENT_READY') {
        // Main website is ready to receive updates
        if (window.dashboard) {
            window.dashboard.updateLivePreview();
        }
    }
});
