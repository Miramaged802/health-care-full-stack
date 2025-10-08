# 🔄 **Step-by-Step Guide: Recreate Profiles Table**

# دليل خطوة بخطوة: إعادة إنشاء جدول الملفات الشخصية

## 📋 **Overview / نظرة عامة**

This guide will help you safely delete the existing profiles table and recreate it with the correct structure to fix the `full_name` column error.

## ⚠️ **Important Warning / تحذير مهم**

**MAKE SURE YOU HAVE A BACKUP OF YOUR DATABASE BEFORE PROCEEDING!**
**تأكد من وجود نسخة احتياطية من قاعدة البيانات قبل المتابعة!**

## 🚀 **Step-by-Step Process / العملية خطوة بخطوة**

### **Step 1: Backup and Delete (الخطوة 1: النسخ الاحتياطي والحذف)**

1. **Go to Supabase Dashboard**

   - Navigate to your project
   - Click on "SQL Editor" in the left sidebar

2. **Run the Backup Script (Choose one option)**

   **Option A: Use the Robust Script (Recommended)**

   ```sql
   -- Copy and paste the entire content of ROBUST_BACKUP_AND_DELETE.sql
   -- Then click "Run" button
   ```

   **Option B: Use the Standard Script**

   ```sql
   -- Copy and paste the entire content of BACKUP_AND_DELETE_PROFILES.sql
   -- Then click "Run" button
   ```

   Both scripts will:

   - ✅ Create a backup table (`profiles_backup`) with all your data
   - ✅ Safely remove all dependencies (triggers, functions, indexes, policies)
   - ✅ Delete the existing profiles table
   - ✅ Verify the deletion was successful

   **Note:** The robust script handles dependency conflicts better and is recommended if you encounter errors.

3. **Verify Backup**
   - Check that `profiles_backup` table exists
   - Confirm it contains all your original data
   - Note the number of rows backed up

### **Step 2: Create New Table (الخطوة 2: إنشاء الجدول الجديد)**

1. **Run the Schema Creation Script**

   ```sql
   -- Copy and paste the entire content of CREATE_PROFILES_TABLE_SCHEMA.sql
   -- Then click "Run" button
   ```

   This script will:

   - ✅ Create a new profiles table with correct structure
   - ✅ Include the `full_name` column properly
   - ✅ Set up all necessary indexes and constraints
   - ✅ Configure RLS policies
   - ✅ Create triggers and functions
   - ✅ Set up automatic profile completion calculation

2. **Verify Table Creation**
   - Check that the new `profiles` table exists
   - Confirm it has the correct structure
   - Verify all columns are present

### **Step 3: Restore Data (الخطوة 3: استعادة البيانات)**

1. **Run the Data Restoration Script**

   ```sql
   -- Copy and paste the entire content of RESTORE_PROFILES_DATA.sql
   -- Then click "Run" button
   ```

   This script will:

   - ✅ Map old column data to new column structure
   - ✅ Restore all your data from the backup
   - ✅ Handle missing or null values gracefully
   - ✅ Verify data quality
   - ✅ Show restoration statistics

2. **Verify Data Restoration**
   - Check that all profiles were restored
   - Confirm data integrity
   - Verify the `full_name` column works

### **Step 4: Test the System (الخطوة 4: اختبار النظام)**

1. **Test Basic Queries**

   ```sql
   -- Test if full_name column works
   SELECT id, email, full_name, role FROM profiles LIMIT 5;

   -- Test profile completion calculation
   SELECT id, full_name, profile_completion_percentage FROM profiles LIMIT 5;
   ```

2. **Test Your Application**
   - Try logging in with existing users
   - Test profile updates
   - Verify the `full_name` error is resolved

## 🔍 **What Each Script Does / ما يفعله كل سكريبت**

### **`ROBUST_BACKUP_AND_DELETE.sql` (Recommended)**

- Creates `profiles_backup` table with all existing data
- Systematically identifies and drops all dependent objects
- Handles dependency conflicts gracefully with CASCADE
- Completely deletes the old profiles table
- Provides comprehensive verification of successful deletion
- Better error handling for complex dependency scenarios

### **`BACKUP_AND_DELETE_PROFILES.sql`**

- Creates `profiles_backup` table with all existing data
- Safely removes all table dependencies
- Completely deletes the old profiles table
- Provides verification of successful deletion

### **`CREATE_PROFILES_TABLE_SCHEMA.sql`**

- Creates new profiles table with 60+ columns
- Includes proper `full_name` column structure
- Sets up comprehensive indexes for performance
- Configures RLS policies for security
- Creates triggers for automatic updates
- Sets up profile completion calculation

### **`RESTORE_PROFILES_DATA.sql`**

- Maps old data structure to new structure
- Restores all data from backup
- Handles data type conversions
- Provides detailed restoration statistics
- Verifies data quality

## 📊 **Expected Results / النتائج المتوقعة**

### **After Step 1 (Backup & Delete)**

- ✅ `profiles_backup` table exists with your data
- ✅ Old `profiles` table is completely removed
- ✅ All dependencies cleaned up

### **After Step 2 (Create New Table)**

- ✅ New `profiles` table exists
- ✅ `full_name` column properly implemented
- ✅ All indexes and constraints created
- ✅ RLS policies configured

### **After Step 3 (Restore Data)**

- ✅ All your data restored
- ✅ `full_name` column populated correctly
- ✅ Profile completion percentages calculated
- ✅ System ready for use

## 🚨 **Troubleshooting / حل المشاكل**

### **If Backup Fails**

- Check if you have sufficient permissions
- Verify the profiles table exists
- Check for any active connections

### **If Table Creation Fails**

- Ensure you're in the correct database
- Check for syntax errors
- Verify all required extensions are enabled

### **If Data Restoration Fails**

- Check data types compatibility
- Verify backup table exists
- Review error messages for specific issues

### **If Application Still Shows Errors**

- Clear browser cache
- Restart your application
- Check database connection settings

## 🔒 **Security Considerations / اعتبارات الأمان**

- All RLS policies are properly configured
- Users can only access their own data
- Admins have appropriate access levels
- Data is protected during the process

## 📈 **Performance Benefits / فوائد الأداء**

- Optimized indexes for common queries
- Full-text search capabilities
- Array indexing for better performance
- Proper constraint checking

## 🎯 **Final Verification / التحقق النهائي**

After completing all steps, verify:

1. **Table Structure**

   ```sql
   SELECT column_name, data_type, is_nullable
   FROM information_schema.columns
   WHERE table_name = 'profiles'
   ORDER BY ordinal_position;
   ```

2. **Data Integrity**

   ```sql
   SELECT COUNT(*) as total_profiles,
          COUNT(full_name) as profiles_with_full_name,
          COUNT(email) as profiles_with_email
   FROM profiles;
   ```

3. **Functionality**
   ```sql
   -- Test profile completion calculation
   SELECT calculate_profile_completion(id) as completion_score
   FROM profiles LIMIT 5;
   ```

## 🎉 **Success Indicators / مؤشرات النجاح**

- ✅ No more "column full_name does not exist" errors
- ✅ All your data is preserved and accessible
- ✅ Profile management works correctly
- ✅ Application functions normally
- ✅ Better performance with new indexes

## 📞 **Need Help? / تحتاج مساعدة؟**

If you encounter any issues:

1. Check the error messages carefully
2. Verify each step completed successfully
3. Ensure you're running scripts in the correct order
4. Check that you have proper database permissions

---

**🚀 Your healthcare system will be fully functional with the correct profiles table structure!**
**سيكون نظام الرعاية الصحية الخاص بك يعمل بكامل طاقته مع هيكل جدول الملفات الشخصية الصحيح!**
