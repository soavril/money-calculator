/**
 * 주휴수당 계산기 - UI 컨트롤러
 */

(function() {
    'use strict';

    // DOM 요소
    const elements = {
        form: null,
        wageTypeRadios: null,
        hourlyWageInput: null,
        workDaysInput: null,
        workHoursInput: null,
        weeklyHoursDisplay: null,
        eligibilityBadge: null,
        resultSection: null,
        ineligibleSection: null,
        wageAnalysisToggle: null,
        wageAnalysisContent: null,
        calculationToggle: null,
        calculationContent: null,
        resetBtn: null
    };

    // 계산기 상수
    const constants = WeeklyAllowanceCalculator.getConstants();

    /**
     * 초기화
     */
    function init() {
        cacheElements();
        bindEvents();
        setDefaultValues();
        updateWeeklyHours();
    }

    /**
     * DOM 요소 캐싱
     */
    function cacheElements() {
        elements.form = document.getElementById('weekly-allowance-form');
        elements.wageTypeRadios = document.querySelectorAll('input[name="wageType"]');
        elements.hourlyWageInput = document.getElementById('hourly-wage');
        elements.workDaysInput = document.getElementById('work-days');
        elements.workHoursInput = document.getElementById('work-hours');
        elements.weeklyHoursDisplay = document.getElementById('weekly-hours-display');
        elements.eligibilityBadge = document.getElementById('eligibility-badge');
        elements.resultSection = document.getElementById('result-section');
        elements.ineligibleSection = document.getElementById('ineligible-section');
        elements.wageAnalysisToggle = document.getElementById('toggle-wage-analysis');
        elements.wageAnalysisContent = document.getElementById('wage-analysis-content');
        elements.calculationToggle = document.getElementById('toggle-calculation');
        elements.calculationContent = document.getElementById('calculation-content');
        elements.resetBtn = document.getElementById('reset-btn');
    }

    /**
     * 이벤트 바인딩
     */
    function bindEvents() {
        // 폼 제출
        if (elements.form) {
            elements.form.addEventListener('submit', handleSubmit);
        }

        // 시급 타입 변경
        elements.wageTypeRadios.forEach(radio => {
            radio.addEventListener('change', handleWageTypeChange);
        });

        // 시급 입력 포맷팅
        if (elements.hourlyWageInput) {
            elements.hourlyWageInput.addEventListener('input', handleWageInput);
            elements.hourlyWageInput.addEventListener('blur', handleWageBlur);
        }

        // 근무일수/시간 변경
        if (elements.workDaysInput) {
            elements.workDaysInput.addEventListener('change', updateWeeklyHours);
        }
        if (elements.workHoursInput) {
            elements.workHoursInput.addEventListener('input', handleHoursInput);
            elements.workHoursInput.addEventListener('change', updateWeeklyHours);
        }

        // +/- 버튼
        document.querySelectorAll('.number-btn').forEach(btn => {
            btn.addEventListener('click', handleNumberButton);
        });

        // 토글 버튼들
        if (elements.wageAnalysisToggle) {
            elements.wageAnalysisToggle.addEventListener('click', () => {
                toggleSection(elements.wageAnalysisContent, elements.wageAnalysisToggle);
            });
        }
        if (elements.calculationToggle) {
            elements.calculationToggle.addEventListener('click', () => {
                toggleSection(elements.calculationContent, elements.calculationToggle);
            });
        }

        // 리셋 버튼
        if (elements.resetBtn) {
            elements.resetBtn.addEventListener('click', handleReset);
        }
    }

    /**
     * 기본값 설정
     */
    function setDefaultValues() {
        // 현재 연도 최저시급 기본값
        const minWage = WeeklyAllowanceCalculator.getMinimumWage();
        if (elements.hourlyWageInput && !elements.hourlyWageInput.value) {
            elements.hourlyWageInput.value = formatNumber(minWage);
        }

        // 연도별 최저시급 표시 업데이트
        updateMinWageDisplay();
    }

    /**
     * 최저시급 표시 업데이트
     */
    function updateMinWageDisplay() {
        const minWageLabel = document.getElementById('min-wage-label');
        if (minWageLabel) {
            const year = constants.CURRENT_YEAR;
            const wage = WeeklyAllowanceCalculator.getMinimumWage(year);
            minWageLabel.textContent = `${year}년 최저시급 ${formatNumber(wage)}원`;
        }
    }

    /**
     * 시급 타입 변경 핸들러
     */
    function handleWageTypeChange(e) {
        const value = e.target.value;
        const minWage = WeeklyAllowanceCalculator.getMinimumWage();
        const probationWage = WeeklyAllowanceCalculator.getProbationWage();

        if (value === 'minimum') {
            elements.hourlyWageInput.value = formatNumber(minWage);
            elements.hourlyWageInput.disabled = true;
        } else if (value === 'probation') {
            elements.hourlyWageInput.value = formatNumber(probationWage);
            elements.hourlyWageInput.disabled = true;
        } else {
            elements.hourlyWageInput.disabled = false;
            elements.hourlyWageInput.focus();
        }
    }

    /**
     * 시급 입력 핸들러
     */
    function handleWageInput(e) {
        const input = e.target;
        let value = input.value.replace(/[^\d]/g, '');

        if (value) {
            value = parseInt(value, 10);
            input.value = formatNumber(value);
        }

        // 직접입력으로 라디오 변경
        const customRadio = document.querySelector('input[name="wageType"][value="custom"]');
        if (customRadio) {
            customRadio.checked = true;
        }
    }

    /**
     * 시급 입력 blur 핸들러
     */
    function handleWageBlur(e) {
        const input = e.target;
        const value = parseFormattedNumber(input.value);

        if (value && value < 1000) {
            // 너무 낮은 값 경고
            showError('hourly-wage-error', '시급이 너무 낮습니다. 다시 확인해주세요.');
        } else {
            clearError('hourly-wage-error');
        }
    }

    /**
     * 근무시간 입력 핸들러
     */
    function handleHoursInput(e) {
        const input = e.target;
        let value = parseFloat(input.value);

        if (value > 24) {
            input.value = 24;
        } else if (value < 0) {
            input.value = 0;
        }
    }

    /**
     * +/- 버튼 핸들러
     */
    function handleNumberButton(e) {
        const btn = e.currentTarget;
        const action = btn.dataset.action;
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);

        if (!input) return;

        let value = parseFloat(input.value) || 0;
        const min = parseFloat(input.min) || 0;
        const max = parseFloat(input.max) || 100;
        const step = parseFloat(input.step) || 1;

        if (action === 'increase') {
            value = Math.min(value + step, max);
        } else if (action === 'decrease') {
            value = Math.max(value - step, min);
        }

        input.value = value;
        updateWeeklyHours();
    }

    /**
     * 주간 근무시간 업데이트
     */
    function updateWeeklyHours() {
        const days = parseInt(elements.workDaysInput?.value) || 0;
        const hours = parseFloat(elements.workHoursInput?.value) || 0;
        const weeklyHours = days * hours;

        // 주간 근무시간 표시
        if (elements.weeklyHoursDisplay) {
            elements.weeklyHoursDisplay.textContent = weeklyHours.toFixed(1);
        }

        // 자격 배지 업데이트
        updateEligibilityBadge(weeklyHours);
    }

    /**
     * 자격 배지 업데이트
     */
    function updateEligibilityBadge(weeklyHours) {
        if (!elements.eligibilityBadge) return;

        if (weeklyHours >= constants.MIN_HOURS_FOR_ALLOWANCE) {
            elements.eligibilityBadge.textContent = '주휴수당 지급 대상';
            elements.eligibilityBadge.className = 'eligibility-badge eligibility-badge--eligible';
        } else if (weeklyHours > 0) {
            const needed = (constants.MIN_HOURS_FOR_ALLOWANCE - weeklyHours).toFixed(1);
            elements.eligibilityBadge.textContent = `${needed}시간 더 필요`;
            elements.eligibilityBadge.className = 'eligibility-badge eligibility-badge--ineligible';
        } else {
            elements.eligibilityBadge.textContent = '';
            elements.eligibilityBadge.className = 'eligibility-badge';
        }
    }

    /**
     * 폼 제출 핸들러
     */
    function handleSubmit(e) {
        e.preventDefault();

        // 입력값 파싱
        const hourlyWage = parseFormattedNumber(elements.hourlyWageInput.value);
        const workDays = parseInt(elements.workDaysInput.value) || 0;
        const workHours = parseFloat(elements.workHoursInput.value) || 0;
        const weeklyHours = workDays * workHours;

        // 유효성 검사
        if (!validateInputs(hourlyWage, workDays, workHours)) {
            return;
        }

        // 계산
        const result = WeeklyAllowanceCalculator.calculate(hourlyWage, weeklyHours);

        // 결과 표시
        displayResult(result, hourlyWage, weeklyHours);
    }

    /**
     * 입력값 유효성 검사
     */
    function validateInputs(hourlyWage, workDays, workHours) {
        let isValid = true;

        if (!hourlyWage || hourlyWage <= 0) {
            showError('hourly-wage-error', '시급을 입력해주세요.');
            isValid = false;
        } else {
            clearError('hourly-wage-error');
        }

        if (!workDays || workDays <= 0) {
            showError('work-days-error', '근무일수를 선택해주세요.');
            isValid = false;
        } else {
            clearError('work-days-error');
        }

        if (!workHours || workHours <= 0) {
            showError('work-hours-error', '근무시간을 입력해주세요.');
            isValid = false;
        } else {
            clearError('work-hours-error');
        }

        return isValid;
    }

    /**
     * 결과 표시
     */
    function displayResult(result, hourlyWage, weeklyHours) {
        // 폼 숨기기
        if (elements.form) {
            elements.form.closest('.card').hidden = true;
        }

        if (result.isEligible) {
            // 지급 대상
            displayEligibleResult(result);
        } else {
            // 미지급 대상
            displayIneligibleResult(result);
        }
    }

    /**
     * 지급 대상 결과 표시
     */
    function displayEligibleResult(result) {
        if (elements.ineligibleSection) {
            elements.ineligibleSection.hidden = true;
        }

        if (elements.resultSection) {
            // 주급/월급 표시
            document.getElementById('result-weekly').textContent = formatNumber(result.weeklyAllowance);
            document.getElementById('result-monthly').textContent = formatNumber(result.monthlyAllowance);

            // 계산 근거
            document.getElementById('calc-weekly-hours').textContent = result.weeklyHours;
            document.getElementById('calc-paid-hours').textContent = result.paidHours.toFixed(1);
            document.getElementById('calc-hourly-wage').textContent = formatNumber(result.hourlyWage);
            document.getElementById('calc-formula').textContent = result.calculation.formula;

            // 시급 분석 (주휴 포함 여부)
            updateWageAnalysis(result.hourlyWage, result.weeklyHours);

            elements.resultSection.hidden = false;
            elements.resultSection.classList.add('fade-in');
            elements.resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /**
     * 미지급 대상 결과 표시
     */
    function displayIneligibleResult(result) {
        if (elements.resultSection) {
            elements.resultSection.hidden = true;
        }

        if (elements.ineligibleSection) {
            document.getElementById('current-hours').textContent = result.weeklyHours.toFixed(1);
            document.getElementById('hours-needed').textContent = result.hoursNeeded.toFixed(1);

            elements.ineligibleSection.hidden = false;
            elements.ineligibleSection.classList.add('fade-in');
            elements.ineligibleSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /**
     * 시급 분석 업데이트
     */
    function updateWageAnalysis(hourlyWage, weeklyHours) {
        const analysis = WeeklyAllowanceCalculator.analyzeWage(hourlyWage, weeklyHours);

        // 주휴 미포함 가정
        document.getElementById('wage-without-allowance').textContent = formatNumber(analysis.withoutAllowance.hourlyWage);
        document.getElementById('wage-with-allowance-calc').textContent = formatNumber(analysis.withoutAllowance.wageWithAllowance);

        // 주휴 포함 가정
        document.getElementById('wage-displayed').textContent = formatNumber(analysis.withAllowance.displayedWage);
        document.getElementById('wage-actual').textContent = formatNumber(analysis.withAllowance.actualHourlyWage);

        // 최저시급 비교
        const minWageStatus = document.getElementById('min-wage-status');
        if (minWageStatus) {
            const minWage = analysis.minimumWage.wage;
            if (analysis.withoutAllowance.isAboveMinimum) {
                minWageStatus.textContent = `최저시급(${formatNumber(minWage)}원) 이상입니다.`;
                minWageStatus.className = 'status-text status-text--ok';
            } else {
                minWageStatus.textContent = `최저시급(${formatNumber(minWage)}원) 미만일 수 있습니다.`;
                minWageStatus.className = 'status-text status-text--warning';
            }
        }
    }

    /**
     * 리셋 핸들러
     */
    function handleReset() {
        // 결과 섹션 숨기기
        if (elements.resultSection) {
            elements.resultSection.hidden = true;
        }
        if (elements.ineligibleSection) {
            elements.ineligibleSection.hidden = true;
        }

        // 폼 표시
        const formCard = elements.form?.closest('.card');
        if (formCard) {
            formCard.hidden = false;
            formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        // 토글 섹션 닫기
        if (elements.wageAnalysisContent) {
            elements.wageAnalysisContent.hidden = true;
        }
        if (elements.calculationContent) {
            elements.calculationContent.hidden = true;
        }
    }

    /**
     * 섹션 토글
     */
    function toggleSection(content, button) {
        if (!content) return;

        const isHidden = content.hidden;
        content.hidden = !isHidden;

        if (button) {
            const text = button.textContent;
            if (isHidden) {
                button.textContent = text.replace('보기', '닫기');
            } else {
                button.textContent = text.replace('닫기', '보기');
            }
        }
    }

    /**
     * 에러 표시
     */
    function showError(elementId, message) {
        const el = document.getElementById(elementId);
        if (el) {
            el.textContent = message;
        }

        // 입력 필드에 에러 클래스 추가
        const inputId = elementId.replace('-error', '');
        const input = document.getElementById(inputId);
        if (input) {
            input.classList.add('error');
        }
    }

    /**
     * 에러 제거
     */
    function clearError(elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            el.textContent = '';
        }

        const inputId = elementId.replace('-error', '');
        const input = document.getElementById(inputId);
        if (input) {
            input.classList.remove('error');
        }
    }

    /**
     * 숫자 포맷팅 (천단위 콤마)
     */
    function formatNumber(num) {
        if (num === null || num === undefined) return '';
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    /**
     * 포맷된 숫자 파싱
     */
    function parseFormattedNumber(str) {
        if (!str) return 0;
        return parseInt(str.replace(/,/g, ''), 10) || 0;
    }

    // DOM 로드 후 초기화
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
