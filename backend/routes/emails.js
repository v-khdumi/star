const express = require('express');
const router = express.Router();
const Email = require('../models/Email');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all emails with optional filters
router.get('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { 
      to_email, 
      from_email,
      email_type, 
      status,
      search,
      page = 1, 
      limit = 10 
    } = req.query;
    
    const filters = {};
    if (to_email) filters.to_email = to_email;
    if (from_email) filters.from_email = from_email;
    if (email_type) filters.email_type = email_type;
    if (status) filters.status = status;
    if (search) filters.search = search;
    
    const result = await Email.findAll(filters, parseInt(page), parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error('Error fetching emails:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get email by ID
router.get('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const email = await Email.findById(req.params.id);
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }
    res.json(email);
  } catch (error) {
    console.error('Error fetching email:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get failed emails for retry
router.get('/failed/list', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { max_retries = 3 } = req.query;
    const failedEmails = await Email.getFailedEmails(parseInt(max_retries));
    res.json(failedEmails);
  } catch (error) {
    console.error('Error fetching failed emails:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get email statistics
router.get('/stats/overview', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const stats = await Email.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching email statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send single email
router.post('/send', protect, async (req, res) => {
  try {
    const {
      to_email,
      subject,
      body_text,
      body_html,
      email_type = 'general',
      template_variables = {}
    } = req.body;

    if (!to_email || !subject || (!body_text && !body_html)) {
      return res.status(400).json({ 
        error: 'Recipient email, subject, and body (text or HTML) are required' 
      });
    }

    // Apply template variables to body content
    let processedBodyText = body_text;
    let processedBodyHtml = body_html;

    if (template_variables && Object.keys(template_variables).length > 0) {
      Object.entries(template_variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        if (processedBodyText) {
          processedBodyText = processedBodyText.replace(new RegExp(placeholder, 'g'), value);
        }
        if (processedBodyHtml) {
          processedBodyHtml = processedBodyHtml.replace(new RegExp(placeholder, 'g'), value);
        }
      });
    }

    const emailData = {
      to_email,
      subject,
      body_text: processedBodyText,
      body_html: processedBodyHtml,
      email_type,
      metadata: { 
        template_variables,
        sent_by_user: req.user.id,
        sent_at: new Date().toISOString()
      }
    };

    const result = await Email.send(emailData);
    res.status(201).json({
      message: 'Email sent successfully',
      email: result.email,
      messageId: result.messageId
    });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email: ' + error.message });
  }
});

// Send bulk emails
router.post('/send-bulk', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ 
        error: 'Emails array is required and must not be empty' 
      });
    }

    // Validate each email object
    for (const email of emails) {
      if (!email.to_email || !email.subject || (!email.body_text && !email.body_html)) {
        return res.status(400).json({ 
          error: 'Each email must have to_email, subject, and body (text or HTML)' 
        });
      }
    }

    // Add metadata to each email
    const enrichedEmails = emails.map(email => ({
      ...email,
      metadata: { 
        ...email.metadata,
        bulk_send: true,
        sent_by_user: req.user.id,
        sent_at: new Date().toISOString()
      }
    }));

    const result = await Email.sendBulk(enrichedEmails);
    
    res.status(201).json({
      message: `Bulk email operation completed`,
      total: result.total,
      successful: result.successful,
      failed: result.failed,
      results: result.results
    });
  } catch (error) {
    console.error('Error sending bulk emails:', error);
    res.status(500).json({ error: 'Failed to send bulk emails: ' + error.message });
  }
});

// Send welcome email
router.post('/send-welcome', protect, async (req, res) => {
  try {
    const { to_email, user_name, institution_name } = req.body;

    if (!to_email || !user_name) {
      return res.status(400).json({ 
        error: 'Recipient email and user name are required' 
      });
    }

    const emailData = {
      to_email,
      subject: 'Welcome to Star CEMEC',
      body_text: `Welcome ${user_name}!\n\nThank you for joining Star CEMEC${institution_name ? ` at ${institution_name}` : ''}.\n\nBest regards,\nStar CEMEC Team`,
      body_html: `
        <h2>Welcome ${user_name}!</h2>
        <p>Thank you for joining Star CEMEC${institution_name ? ` at <strong>${institution_name}</strong>` : ''}.</p>
        <p>We're excited to have you as part of our community.</p>
        <p>Best regards,<br>Star CEMEC Team</p>
      `,
      email_type: 'welcome',
      metadata: { 
        user_name,
        institution_name,
        sent_by_user: req.user.id 
      }
    };

    const result = await Email.send(emailData);
    res.status(201).json({
      message: 'Welcome email sent successfully',
      email: result.email
    });
  } catch (error) {
    console.error('Error sending welcome email:', error);
    res.status(500).json({ error: 'Failed to send welcome email: ' + error.message });
  }
});

// Send password reset email
router.post('/send-password-reset', protect, async (req, res) => {
  try {
    const { to_email, user_name, reset_link } = req.body;

    if (!to_email || !reset_link) {
      return res.status(400).json({ 
        error: 'Recipient email and reset link are required' 
      });
    }

    const emailData = {
      to_email,
      subject: 'Password Reset - Star CEMEC',
      body_text: `Hello ${user_name || ''},\n\nYou requested a password reset. Click the link below to reset your password:\n\n${reset_link}\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nStar CEMEC Team`,
      body_html: `
        <h2>Password Reset</h2>
        <p>Hello ${user_name || ''},</p>
        <p>You requested a password reset. Click the button below to reset your password:</p>
        <p><a href="${reset_link}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
        <p>If the button doesn't work, copy and paste this link: ${reset_link}</p>
        <p>If you didn't request this, please ignore this email.</p>
        <p>Best regards,<br>Star CEMEC Team</p>
      `,
      email_type: 'password_reset',
      metadata: { 
        user_name,
        reset_link,
        sent_by_user: req.user.id 
      }
    };

    const result = await Email.send(emailData);
    res.status(201).json({
      message: 'Password reset email sent successfully',
      email: result.email
    });
  } catch (error) {
    console.error('Error sending password reset email:', error);
    res.status(500).json({ error: 'Failed to send password reset email: ' + error.message });
  }
});

// Send notification email
router.post('/send-notification', protect, async (req, res) => {
  try {
    const { 
      to_email, 
      subject,
      message,
      notification_type = 'general',
      action_url 
    } = req.body;

    if (!to_email || !subject || !message) {
      return res.status(400).json({ 
        error: 'Recipient email, subject, and message are required' 
      });
    }

    const emailData = {
      to_email,
      subject: `[Star CEMEC] ${subject}`,
      body_text: `${message}${action_url ? `\n\nView details: ${action_url}` : ''}\n\nBest regards,\nStar CEMEC Team`,
      body_html: `
        <h2>${subject}</h2>
        <p>${message}</p>
        ${action_url ? `<p><a href="${action_url}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Details</a></p>` : ''}
        <p>Best regards,<br>Star CEMEC Team</p>
      `,
      email_type: 'notification',
      metadata: { 
        notification_type,
        action_url,
        sent_by_user: req.user.id 
      }
    };

    const result = await Email.send(emailData);
    res.status(201).json({
      message: 'Notification email sent successfully',
      email: result.email
    });
  } catch (error) {
    console.error('Error sending notification email:', error);
    res.status(500).json({ error: 'Failed to send notification email: ' + error.message });
  }
});

// Retry failed emails
router.post('/retry-failed', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { max_retries = 3 } = req.body;
    
    const result = await Email.retryFailed(max_retries);
    
    res.json({
      message: 'Retry operation completed',
      retried: result.retried,
      successful: result.successful,
      stillFailed: result.stillFailed,
      results: result.results
    });
  } catch (error) {
    console.error('Error retrying failed emails:', error);
    res.status(500).json({ error: 'Failed to retry emails: ' + error.message });
  }
});

// Update email status (for manual status changes)
router.patch('/:id/status', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { status, error_message, metadata } = req.body;
    
    if (!status || !['pending', 'sent', 'failed', 'retrying'].includes(status)) {
      return res.status(400).json({ 
        error: 'Valid status is required (pending, sent, failed, retrying)' 
      });
    }

    const result = await Email.updateStatus(req.params.id, status, error_message, metadata);
    
    if (!result) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json({
      message: 'Email status updated successfully',
      email: result
    });
  } catch (error) {
    console.error('Error updating email status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete email record (admin only)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const email = await Email.findById(req.params.id);
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    await Email.delete(req.params.id);
    
    res.json({ message: 'Email record deleted successfully' });
  } catch (error) {
    console.error('Error deleting email:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
