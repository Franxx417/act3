<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['section']) || !isset($input['data'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid input data']);
    exit;
}

$section = $input['section'];
$data = $input['data'];
$htmlFile = 'index.html';

// Read the current HTML file
if (!file_exists($htmlFile)) {
    http_response_code(404);
    echo json_encode(['error' => 'HTML file not found']);
    exit;
}

$html = file_get_contents($htmlFile);

try {
    switch ($section) {
        case 'hero':
            $html = updateHeroSection($html, $data);
            break;
        case 'stats':
            $html = updateStatsSection($html, $data);
            break;
        case 'about':
            $html = updateAboutSection($html, $data);
            break;
        case 'how':
            $html = updateHowSection($html, $data);
            break;
        case 'doctors':
            $html = updateDoctorsSection($html, $data);
            break;
        case 'testimonials':
            $html = updateTestimonialsSection($html, $data);
            break;
        default:
            throw new Exception('Unknown section: ' . $section);
    }

    // Create backup
    $backupFile = 'backups/index_' . date('Y-m-d_H-i-s') . '.html';
    if (!is_dir('backups')) {
        mkdir('backups', 0755, true);
    }
    file_put_contents($backupFile, file_get_contents($htmlFile));

    // Write updated HTML
    if (file_put_contents($htmlFile, $html) === false) {
        throw new Exception('Failed to write HTML file');
    }

    echo json_encode(['success' => true, 'message' => ucfirst($section) . ' section updated successfully']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}

function updateHeroSection($html, $data) {
    // Update hero title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<h1>.*?Our Best <span class="accent">)([^<]+)(<\/span>.*?<span class="accent">)([^<]+)(<\/span>.*?<\/h1>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3Online$5',
            $html
        );
    }

    // Update hero subtitle
    if (isset($data['subtitle'])) {
        $html = preg_replace(
            '/(<p class="subtitle">)([^<]+)(<\/p>)/s',
            '$1' . htmlspecialchars($data['subtitle']) . '$3',
            $html
        );
    }

    // Update button text
    if (isset($data['buttonText'])) {
        $html = preg_replace(
            '/(<a href="#" class="btn btn-primary btn-xl shadow-lift">)([^<]+)(<\/a>)/s',
            '$1' . htmlspecialchars($data['buttonText']) . '$3',
            $html
        );
    }

    // Update hero image (if provided)
    if (isset($data['image']) && !empty($data['image'])) {
        // This would handle image upload and update the src attribute
        // For now, we'll just update the alt text or keep the existing image
    }

    return $html;
}

function updateStatsSection($html, $data) {
    // Update stats title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<div class="stats-header">.*?<h2>)([^<]+)(<\/h2>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3',
            $html
        );
    }

    // Update stats subtitle
    if (isset($data['subtitle'])) {
        $html = preg_replace(
            '/(<p class="subtitle">)([^<]+)(<\/p>)/s',
            '$1' . htmlspecialchars($data['subtitle']) . '$3',
            $html,
            1 // Only replace the first occurrence (in stats section)
        );
    }

    // Update individual stats
    if (isset($data['stats']) && is_array($data['stats'])) {
        $statsPattern = '/(<div class="stats-grid">)(.*?)(<\/div>)/s';
        if (preg_match($statsPattern, $html, $matches)) {
            $statsContent = $matches[2];
            
            foreach ($data['stats'] as $index => $stat) {
                if (isset($stat['value']) && isset($stat['label'])) {
                    $statPattern = '/(<div class="stat">.*?<div class="value">)([^<]+)(.*?<div class="label">)([^<]+)(.*?<\/div>.*?<\/div>)/s';
                    $statsContent = preg_replace(
                        $statPattern,
                        '$1' . htmlspecialchars($stat['value']) . '$3' . htmlspecialchars($stat['label']) . '$5',
                        $statsContent,
                        1
                    );
                }
            }
            
            $html = str_replace($matches[0], $matches[1] . $statsContent . $matches[3], $html);
        }
    }

    return $html;
}

function updateAboutSection($html, $data) {
    // Update about title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<section id="about".*?<h2>)([^<]+)(<\/h2>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3',
            $html
        );
    }

    // Update first paragraph
    if (isset($data['description1'])) {
        $html = preg_replace(
            '/(<section id="about".*?<h2>.*?<\/h2>.*?<p>)([^<]+)(<\/p>)/s',
            '$1' . htmlspecialchars($data['description1']) . '$3',
            $html
        );
    }

    // Update second paragraph
    if (isset($data['description2'])) {
        $html = preg_replace(
            '/(<section id="about".*?<p>.*?<\/p>.*?<p>)([^<]+)(<\/p>)/s',
            '$1' . htmlspecialchars($data['description2']) . '$3',
            $html
        );
    }

    return $html;
}

function updateHowSection($html, $data) {
    // Update how section title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<section id="how".*?<h2>)([^<]+)(<\/h2>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3',
            $html
        );
    }

    // Update steps
    if (isset($data['steps']) && is_array($data['steps'])) {
        foreach ($data['steps'] as $index => $step) {
            $stepNum = $index + 1;
            if (isset($step['title'])) {
                $html = preg_replace(
                    '/(<span class="step-num">0' . $stepNum . '<\/span>.*?<h4>)([^<]+)(<\/h4>)/s',
                    '$1' . htmlspecialchars($step['title']) . '$3',
                    $html
                );
            }
            if (isset($step['description'])) {
                $html = preg_replace(
                    '/(<span class="step-num">0' . $stepNum . '<\/span>.*?<h4>.*?<\/h4>.*?<p>)([^<]+)(<\/p>)/s',
                    '$1' . htmlspecialchars($step['description']) . '$3',
                    $html
                );
            }
        }
    }

    return $html;
}

function updateDoctorsSection($html, $data) {
    // Update doctors section title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<section id="doctors".*?<h2>)([^<]+)(<\/h2>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3',
            $html
        );
    }

    // Update doctors section subtitle
    if (isset($data['subtitle'])) {
        $html = preg_replace(
            '/(<section id="doctors".*?<p class="subtitle">)([^<]+)(<\/p>)/s',
            '$1' . htmlspecialchars($data['subtitle']) . '$3',
            $html
        );
    }

    return $html;
}

function updateTestimonialsSection($html, $data) {
    // Update testimonials section title
    if (isset($data['title'])) {
        $html = preg_replace(
            '/(<section id="testimonials".*?<h2>)([^<]+)(<\/h2>)/s',
            '$1' . htmlspecialchars($data['title']) . '$3',
            $html
        );
    }

    return $html;
}
?>
