/**
 * Simple Scroll Animations
 * Uses IntersectionObserver to trigger fade-in animations when elements enter viewport
 * 
 * Usage:
 * Add class 'fade-in' or 'fade-in-up' to any element you want to animate
 * Example: <div class="fade-in-up">Content</div>
 */

(function() {
    'use strict';

    // Check if IntersectionObserver is supported
    if (!('IntersectionObserver' in window)) {
        // Fallback: show all elements immediately if IntersectionObserver is not supported
        const animatedElements = document.querySelectorAll('.fade-in, .fade-in-up');
        animatedElements.forEach(el => {
            el.style.opacity = '1';
            el.style.transform = 'none';
        });
        return;
    }

    // Configuration
    const options = {
        root: null, // viewport
        rootMargin: '0px 0px -50px 0px', // Trigger slightly before element enters viewport
        threshold: 0.15 // Trigger when 15% of element is visible
    };

    // Callback function for IntersectionObserver
    function handleIntersection(entries, observer) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Add 'animate' class to trigger animation
                entry.target.classList.add('animate');
                // Optionally stop observing this element after animation
                observer.unobserve(entry.target);
            }
        });
    }

    // Create IntersectionObserver instance
    const observer = new IntersectionObserver(handleIntersection, options);

    // Initialize animations when DOM is ready
    function initScrollAnimations() {
        // Find all elements with animation classes
        const animatedElements = document.querySelectorAll('.fade-in, .fade-in-up');
        
        // Observe each element
        animatedElements.forEach(element => {
            observer.observe(element);
        });
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initScrollAnimations);
    } else {
        // DOM is already ready
        initScrollAnimations();
    }

    // Re-initialize for dynamically loaded content (optional)
    // This can be called after AJAX content loads
    window.reinitScrollAnimations = function() {
        const newElements = document.querySelectorAll('.fade-in:not(.animate), .fade-in-up:not(.animate)');
        newElements.forEach(element => {
            observer.observe(element);
        });
    };
})();

